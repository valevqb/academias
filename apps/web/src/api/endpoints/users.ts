import type {
  AssignUserStoresRequestDto,
  CreateUserRequestDto,
  IPaginationMeta,
  IUser,
  UpdateUserRequestDto,
} from "@gym-platform/types";

import { apiClient } from "@/api/client";
import { stripUndefined } from "@/lib/strip-undefined";

export interface IListUsersResponse {
  data: IUser[];
  meta: IPaginationMeta;
}

export async function listUsers(params?: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  storeId?: string;
  merchantId?: string;
}): Promise<IListUsersResponse> {
  const { data } = await apiClient.get<IListUsersResponse>("/users", {
    params: stripUndefined(params ?? {}),
  });
  return data;
}

export async function getUser(
  id: string,
  params?: { merchantId?: string },
): Promise<IUser> {
  const { data } = await apiClient.get<{ data: IUser }>(`/users/${id}`, {
    params: stripUndefined(params ?? {}),
  });
  return data.data;
}

export async function createUser(
  body: CreateUserRequestDto,
  params?: { merchantId?: string },
): Promise<IUser> {
  const { data } = await apiClient.post<{ data: IUser }>("/users", body, {
    params: stripUndefined(params ?? {}),
  });
  return data.data;
}

export async function updateUser(
  id: string,
  body: UpdateUserRequestDto,
  params?: { merchantId?: string },
): Promise<IUser> {
  const { data } = await apiClient.patch<{ data: IUser }>(
    `/users/${id}`,
    body,
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}

export async function deactivateUser(
  id: string,
  params?: { merchantId?: string },
): Promise<IUser> {
  const { data } = await apiClient.delete<{ data: IUser }>(`/users/${id}`, {
    params: stripUndefined(params ?? {}),
  });
  return data.data;
}

export async function assignUserStores(
  id: string,
  body: AssignUserStoresRequestDto,
  params?: { merchantId?: string },
): Promise<IUser> {
  const { data } = await apiClient.post<{ data: IUser }>(
    `/users/${id}/stores`,
    body,
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}
