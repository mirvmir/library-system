import { API_URL, ACCESS_TOKEN_KEY } from "../constants/config";
import { buildUserFromAuthResponse, isTokenExpired } from "../auth/jwt";
import { ApiError, safeJson } from "../utils/helpers";

let refreshPromise = null;

const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
];

function isPublicAuthPath(path) {
  return PUBLIC_AUTH_PATHS.some((publicPath) => path === publicPath || path.startsWith(`${publicPath}?`));
}

export async function refreshAccessToken(saveAccessToken) {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then(async (response) => {
        const text = await response.text();
        const data = text ? safeJson(text) : null;

        if (!response.ok || !data?.accessToken) {
          saveAccessToken("");
          return false;
        }

        saveAccessToken(data.accessToken, buildUserFromAuthResponse(data));
        return true;
      })
      .catch(() => {
        saveAccessToken("");
        return false;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function logoutOnBackend() {
  try {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // Даже если backend недоступен, frontend всё равно чистит localStorage.
  }
}

export function createApiFetch({ saveAccessToken, setAuthRequired }) {
  return async function apiFetch(path, options = {}, retry = true) {
    const { skipAuth = false, ...fetchOptions } = options;
    const isPublicRequest = skipAuth || isPublicAuthPath(path);
    const headers = new Headers(fetchOptions.headers || {});
    const hasBody = fetchOptions.body !== undefined && fetchOptions.body !== null;

    if (hasBody && !(fetchOptions.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }

    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    const tokenExpired = Boolean(token && isTokenExpired(token));

    // Для публичных auth-запросов (/auth/register, /auth/login) не пытаемся обновлять refresh.
    // Если остался старый accessToken, просто очищаем localStorage и продолжаем запрос как гость.
    if (isPublicRequest && tokenExpired) {
      saveAccessToken("");
    }

    if (!isPublicRequest && tokenExpired) {
      saveAccessToken("");

      const refreshed = await refreshAccessToken(saveAccessToken);
      if (refreshed) {
        return apiFetch(path, options, false);
      }

      setAuthRequired(true);
      throw new ApiError(401, "Нужно войти в аккаунт", "UNAUTHORIZED");
    }

    if (!isPublicRequest && token && !tokenExpired) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(`${API_URL}${path}`, {
      ...fetchOptions,
      headers,
      credentials: "include",
    });

    if (!isPublicRequest && response.status === 401 && retry) {
      const refreshed = await refreshAccessToken(saveAccessToken);
      if (refreshed) {
        return apiFetch(path, options, false);
      }

      setAuthRequired(true);
      throw new ApiError(401, "Нужно войти в аккаунт", "UNAUTHORIZED");
    }

    const text = await response.text();
    const data = text ? safeJson(text) : null;

    if (!response.ok) {
      const message = data?.message || data?.error || `Ошибка ${response.status}`;
      const errorCode = data?.errorCode || data?.code || data?.error;

      if (!isPublicRequest && (response.status === 401 || response.status === 403 || data?.error === "Invalid or expired token")) {
        setAuthRequired(true);
      }

      throw new ApiError(response.status, message, errorCode, data);
    }

    return data;
  };
}
