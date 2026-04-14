import type {
  IAuthTokensResponse,
  IRefreshTokenRequestDto,
} from "@gym-platform/types";
import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import {
  AUTH_STORAGE_CHANGE_EVENT,
  clearSession,
  getAccessToken,
  getRefreshToken,
  setSession,
} from "@/lib/auth-storage";

const baseURL =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

const refreshClient = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

export const apiClient = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

let refreshPromise: Promise<string> | null = null;

function isAuthRequestPath(url: string | undefined): boolean {
  if (url == null) {
    return false;
  }
  return (
    url.includes("/auth/login") ||
    url.includes("/auth/refresh") ||
    url.includes("/auth/logout")
  );
}

function refreshAccessToken(): Promise<string> {
  if (refreshPromise != null) {
    return refreshPromise;
  }
  refreshPromise = (async (): Promise<string> => {
    const refreshToken = getRefreshToken();
    if (refreshToken == null || refreshToken === "") {
      throw new Error("Missing refresh token");
    }
    const body: IRefreshTokenRequestDto = { refreshToken };
    const { data } = await refreshClient.post<{ data: IAuthTokensResponse }>(
      "/auth/refresh",
      body,
    );
    setSession(data.data);
    return data.data.accessToken;
  })()
    .catch((err: unknown) => {
      clearSession();
      window.dispatchEvent(new Event(AUTH_STORAGE_CHANGE_EVENT));
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.startsWith("/login")
      ) {
        window.location.assign("/login");
      }
      throw err;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token != null && token !== "") {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;
    if (original == null) {
      return Promise.reject(error);
    }
    const status = error.response?.status;
    if (status !== 401) {
      return Promise.reject(error);
    }
    if (original._retry === true) {
      return Promise.reject(error);
    }
    if (isAuthRequestPath(original.url)) {
      return Promise.reject(error);
    }
    original._retry = true;
    try {
      const accessToken = await refreshAccessToken();
      original.headers.Authorization = `Bearer ${accessToken}`;
      return apiClient.request(original);
    } catch {
      return Promise.reject(error);
    }
  },
);
