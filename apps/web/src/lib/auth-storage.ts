import type { IAuthTokensResponse, IAuthUserResponse } from "@gym-platform/types";

const ACCESS_KEY = "gym_platform_access_token";
const REFRESH_KEY = "gym_platform_refresh_token";
const USER_KEY = "gym_platform_user";

export const AUTH_STORAGE_CHANGE_EVENT = "gym-platform-auth-storage";

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function getStoredUser(): IAuthUserResponse | null {
  const raw = localStorage.getItem(USER_KEY);
  if (raw == null || raw === "") {
    return null;
  }
  try {
    return JSON.parse(raw) as IAuthUserResponse;
  } catch {
    return null;
  }
}

export function setSession(payload: IAuthTokensResponse): void {
  localStorage.setItem(ACCESS_KEY, payload.accessToken);
  localStorage.setItem(REFRESH_KEY, payload.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(payload.user));
  window.dispatchEvent(new Event(AUTH_STORAGE_CHANGE_EVENT));
}

/** Actualiza solo el usuario en sesión (mismo origen que login/refresh). */
export function setStoredUser(user: IAuthUserResponse): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(AUTH_STORAGE_CHANGE_EVENT));
}

export function clearSession(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(AUTH_STORAGE_CHANGE_EVENT));
}
