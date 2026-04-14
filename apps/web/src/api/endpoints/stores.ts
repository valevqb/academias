import type {
  CreateStoreRequestDto,
  IStore,
  IWeeklyScheduleView,
  UpdateStoreRequestDto,
} from "@gym-platform/types";

import { apiClient } from "@/api/client";
import { stripUndefined } from "@/lib/strip-undefined";

export async function listStores(params?: {
  merchantId?: string;
}): Promise<IStore[]> {
  const { data } = await apiClient.get<{ data: IStore[] }>("/stores", {
    params: stripUndefined(params ?? {}),
  });
  return data.data;
}

export async function getStore(
  id: string,
  params?: { merchantId?: string },
): Promise<IStore> {
  const { data } = await apiClient.get<{ data: IStore }>(`/stores/${id}`, {
    params: stripUndefined(params ?? {}),
  });
  return data.data;
}

export async function createStore(
  body: CreateStoreRequestDto,
  params?: { merchantId?: string },
): Promise<IStore> {
  const { data } = await apiClient.post<{ data: IStore }>("/stores", body, {
    params: stripUndefined(params ?? {}),
  });
  return data.data;
}

export async function updateStore(
  id: string,
  body: UpdateStoreRequestDto,
  params?: { merchantId?: string },
): Promise<IStore> {
  const { data } = await apiClient.patch<{ data: IStore }>(
    `/stores/${id}`,
    body,
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}

export async function getStoreWeeklySchedule(
  storeId: string,
  week: string,
  params?: { merchantId?: string },
): Promise<IWeeklyScheduleView> {
  const { data } = await apiClient.get<{ data: IWeeklyScheduleView }>(
    `/stores/${storeId}/weekly-schedule`,
    {
      params: stripUndefined({ week, ...(params ?? {}) }),
    },
  );
  return data.data;
}
