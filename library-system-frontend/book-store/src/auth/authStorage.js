import { ACCESS_TOKEN_KEY, AUTH_USER_KEY } from "../constants/config";
import { getUserFromToken, isTokenExpired } from "./jwt";

export function clearAuthStorage() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || "null");
  } catch {
    return null;
  }
}

export function getStoredAccessToken() {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);

  if (!token || isTokenExpired(token)) {
    clearAuthStorage();
    return "";
  }

  return token;
}

export function getInitialUser() {
  const token = getStoredAccessToken();
  return token ? getStoredUser() || getUserFromToken(token) : null;
}
