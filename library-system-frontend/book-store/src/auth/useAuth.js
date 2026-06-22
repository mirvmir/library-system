import { useCallback, useState } from "react";
import { ACCESS_TOKEN_KEY, AUTH_USER_KEY } from "../constants/config";
import { getUserFromToken } from "./jwt";
import { clearAuthStorage, getInitialUser, getStoredAccessToken } from "./authStorage";
import { logoutOnBackend } from "../api/apiClient";

export function useAuth() {
  const [accessToken, setAccessToken] = useState(() => getStoredAccessToken());
  const [currentUser, setCurrentUser] = useState(() => getInitialUser());
  const [authRequired, setAuthRequired] = useState(false);

  const saveAccessToken = useCallback((token, userFromResponse = null) => {
    if (!token) {
      clearAuthStorage();
      setAccessToken("");
      setCurrentUser(null);
      return;
    }

    const nextUser = userFromResponse || getUserFromToken(token);

    localStorage.setItem(ACCESS_TOKEN_KEY, token);
    if (nextUser) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
    }

    setAccessToken(token);
    setCurrentUser(nextUser);
    setAuthRequired(false);
  }, []);

  const logout = useCallback(async () => {
    await logoutOnBackend();
    saveAccessToken("");
    setAuthRequired(true);
  }, [saveAccessToken]);

  return {
    accessToken,
    currentUser,
    authRequired,
    setAuthRequired,
    saveAccessToken,
    logout,
  };
}
