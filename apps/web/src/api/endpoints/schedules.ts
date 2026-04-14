import { apiClient } from "@/api/client";
import { stripUndefined } from "@/lib/strip-undefined";

export async function deleteSchedule(
  id: string,
  params?: { merchantId?: string },
): Promise<void> {
  await apiClient.delete(`/schedules/${id}`, {
    params: stripUndefined(params ?? {}),
  });
}
