import type {
  CreateMerchantRequestDto,
  IMerchant,
  IPaginationMeta,
  UpdateMerchantRequestDto,
  UpdateMerchantStatusRequestDto,
} from "@gym-platform/types";

import { apiClient } from "@/api/client";
import { stripUndefined } from "@/lib/strip-undefined";

export interface IListMerchantsResponse {
  data: IMerchant[];
  meta: IPaginationMeta;
}

/**
 * Acepta `{ data, meta }` o, si el interceptor envolvió la respuesta, `{ data: { data, meta } }`.
 */
function parseMerchantsListPayload(raw: unknown): IListMerchantsResponse {
  if (raw == null || typeof raw !== "object") {
    throw new Error("Respuesta de organizaciones vacía o inválida");
  }
  const root = raw as Record<string, unknown>;
  if (Array.isArray(root.data) && root.meta != null && typeof root.meta === "object") {
    return {
      data: root.data as IMerchant[],
      meta: root.meta as IPaginationMeta,
    };
  }
  const nested = root.data;
  if (nested != null && typeof nested === "object") {
    const mid = nested as Record<string, unknown>;
    if (Array.isArray(mid.data) && mid.meta != null && typeof mid.meta === "object") {
      return {
        data: mid.data as IMerchant[],
        meta: mid.meta as IPaginationMeta,
      };
    }
  }
  throw new Error("Formato de lista de organizaciones no reconocido");
}

function isMerchantPayload(o: Record<string, unknown>): boolean {
  return (
    typeof o.id === "string" &&
    typeof o.name === "string" &&
    typeof o.slug === "string" &&
    typeof o.status === "string" &&
    typeof o.plan === "string" &&
    o.settings !== undefined &&
    o.settings !== null &&
    typeof o.settings === "object" &&
    !Array.isArray(o.settings)
  );
}

/**
 * Acepta el merchant plano o `{ data: merchant }` por si la respuesta se envolvió dos veces.
 */
function parseMerchantEntityPayload(raw: unknown): IMerchant {
  if (raw == null || typeof raw !== "object") {
    throw new Error("Respuesta de organización vacía o inválida");
  }
  const root = raw as Record<string, unknown>;
  if (isMerchantPayload(root)) {
    return root as IMerchant;
  }
  const inner = root.data;
  if (
    inner != null &&
    typeof inner === "object" &&
    isMerchantPayload(inner as Record<string, unknown>)
  ) {
    return inner as IMerchant;
  }
  const deep = (inner as Record<string, unknown> | undefined)?.data;
  if (
    deep != null &&
    typeof deep === "object" &&
    isMerchantPayload(deep as Record<string, unknown>)
  ) {
    return deep as IMerchant;
  }
  throw new Error("Formato de organización no reconocido");
}

export async function listMerchants(params?: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<IListMerchantsResponse> {
  const res = await apiClient.get<unknown>("/merchants", {
    params: stripUndefined(
      (params ?? {}) as Record<string, unknown>,
    ),
  });
  return parseMerchantsListPayload(res.data);
}

export async function getMerchant(id: string): Promise<IMerchant> {
  const { data } = await apiClient.get<unknown>(`/merchants/${id}`);
  return parseMerchantEntityPayload(data);
}

export async function createMerchant(
  body: CreateMerchantRequestDto,
): Promise<IMerchant> {
  const { data } = await apiClient.post<unknown>("/merchants", body);
  return parseMerchantEntityPayload(data);
}

export async function updateMerchant(
  id: string,
  body: UpdateMerchantRequestDto,
): Promise<IMerchant> {
  const { data } = await apiClient.patch<unknown>(`/merchants/${id}`, body);
  return parseMerchantEntityPayload(data);
}

export async function updateMerchantStatus(
  id: string,
  body: UpdateMerchantStatusRequestDto,
): Promise<IMerchant> {
  const { data } = await apiClient.patch<unknown>(
    `/merchants/${id}/status`,
    body,
  );
  return parseMerchantEntityPayload(data);
}
