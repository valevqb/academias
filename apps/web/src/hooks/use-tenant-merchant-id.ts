import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

import { useAuth } from "@/hooks/use-auth";
import {
  isValidUuidV4,
  readStoredSuperAdminMerchantId,
  writeStoredSuperAdminMerchantId,
} from "@/lib/super-admin-merchant-storage";

/**
 * `merchantId` en query para SUPER_ADMIN (o el último guardado en localStorage);
 * para el resto, el del JWT.
 */
export function useTenantMerchantId(): string | undefined {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const fromQueryRaw = searchParams.get("merchantId");
  const fromQuery = fromQueryRaw?.trim() ?? "";

  useEffect(() => {
    if (user?.role !== "SUPER_ADMIN") {
      return;
    }
    if (isValidUuidV4(fromQuery)) {
      writeStoredSuperAdminMerchantId(fromQuery);
    }
  }, [user?.role, fromQuery]);

  if (user?.role === "SUPER_ADMIN") {
    if (isValidUuidV4(fromQuery)) {
      return fromQuery;
    }
    return readStoredSuperAdminMerchantId();
  }
  return user?.merchantId ?? undefined;
}
