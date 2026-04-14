import type {
  CreateClassRequestDto,
  CreateClassScheduleRequestDto,
  IClass,
  IClassDetail,
  IClassListItem,
  IClassScheduleApi,
} from "@gym-platform/types";

import { apiClient } from "@/api/client";
import { stripUndefined } from "@/lib/strip-undefined";

export async function listClasses(params?: {
  search?: string;
  storeId?: string;
  instructorId?: string;
  merchantId?: string;
  active?: boolean;
}): Promise<IClassListItem[]> {
  const { data } = await apiClient.get<{ data: IClassListItem[] }>(
    "/classes",
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}

export async function getClass(
  id: string,
  params?: { merchantId?: string },
): Promise<IClassDetail> {
  const { data } = await apiClient.get<{ data: IClassDetail }>(
    `/classes/${id}`,
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}

export async function createClass(
  body: CreateClassRequestDto,
  params?: { merchantId?: string },
): Promise<IClass> {
  const { data } = await apiClient.post<{ data: IClass }>("/classes", body, {
    params: stripUndefined(params ?? {}),
  });
  return data.data;
}

export async function updateClass(
  id: string,
  body: Partial<CreateClassRequestDto>,
  params?: { merchantId?: string },
): Promise<IClass> {
  const { data } = await apiClient.patch<{ data: IClass }>(
    `/classes/${id}`,
    body,
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}

export async function deactivateClass(
  id: string,
  params?: { merchantId?: string },
): Promise<IClass> {
  const { data } = await apiClient.delete<{ data: IClass }>(
    `/classes/${id}`,
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}

export async function listClassSchedules(
  classId: string,
  params?: { merchantId?: string },
): Promise<IClassScheduleApi[]> {
  const { data } = await apiClient.get<{ data: IClassScheduleApi[] }>(
    `/classes/${classId}/schedules`,
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}

export async function createClassSchedule(
  classId: string,
  body: CreateClassScheduleRequestDto,
  params?: { merchantId?: string },
): Promise<IClassScheduleApi> {
  const { data } = await apiClient.post<{ data: IClassScheduleApi }>(
    `/classes/${classId}/schedules`,
    body,
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}
