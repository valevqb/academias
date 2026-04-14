import type {
  IAuthTokensResponse,
  IAuthUserResponse,
  ILoginRequestDto,
  IRefreshTokenRequestDto,
} from "@gym-platform/types";

import { apiClient } from "@/api/client";

export async function login(
  body: ILoginRequestDto,
): Promise<IAuthTokensResponse> {
  const { data } = await apiClient.post<{ data: IAuthTokensResponse }>(
    "/auth/login",
    body,
  );
  return data.data;
}

export async function refreshTokens(
  body: IRefreshTokenRequestDto,
): Promise<IAuthTokensResponse> {
  const { data } = await apiClient.post<{ data: IAuthTokensResponse }>(
    "/auth/refresh",
    body,
  );
  return data.data;
}

export async function logout(refreshToken: string): Promise<void> {
  await apiClient.post<{ data: { success: boolean } }>("/auth/logout", {
    refreshToken,
  });
}

/** Perfil según la base de datos (alinear rol de la UI con el que usa la API). */
export async function getCurrentUser(): Promise<IAuthUserResponse> {
  const { data } = await apiClient.get<{ data: IAuthUserResponse }>("/auth/me");
  return data.data;
}
