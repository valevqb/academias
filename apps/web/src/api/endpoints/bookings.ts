import type {
  IBookingApi,
  IBookingDetailView,
  IBookingListItem,
  IBookingMyItem,
  IPaginationMeta,
  PatchBookingStatusRequestDto,
} from "@gym-platform/types";

import { apiClient } from "@/api/client";
import { stripUndefined } from "@/lib/strip-undefined";

export interface IListBookingsResponse {
  data: IBookingListItem[];
  meta: IPaginationMeta;
}

export async function listBookings(params?: {
  page?: number;
  limit?: number;
  storeId?: string;
  classId?: string;
  clientId?: string;
  date?: string;
  status?: string;
  merchantId?: string;
}): Promise<IListBookingsResponse> {
  const { data } = await apiClient.get<IListBookingsResponse>("/bookings", {
    params: stripUndefined(params ?? {}),
  });
  return data;
}

export async function getBookingDetail(
  id: string,
  params?: { merchantId?: string },
): Promise<IBookingDetailView> {
  const { data } = await apiClient.get<IBookingDetailView>(`/bookings/${id}`, {
    params: stripUndefined(params ?? {}),
  });
  return data;
}

export async function listMyBookings(): Promise<IBookingMyItem[]> {
  const { data } = await apiClient.get<{ data: IBookingMyItem[] }>(
    "/bookings/my",
  );
  return data.data;
}

export async function cancelBooking(
  id: string,
  params?: { merchantId?: string },
): Promise<IBookingApi> {
  const { data } = await apiClient.patch<{ data: IBookingApi }>(
    `/bookings/${id}/cancel`,
    {},
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}

export async function patchBookingStatus(
  id: string,
  body: PatchBookingStatusRequestDto,
  params?: { merchantId?: string },
): Promise<IBookingApi> {
  const { data } = await apiClient.patch<{ data: IBookingApi }>(
    `/bookings/${id}/status`,
    body,
    { params: stripUndefined(params ?? {}) },
  );
  return data.data;
}
