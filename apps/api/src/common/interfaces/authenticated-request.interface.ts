import type { UserRole } from "@gym-platform/types";

/** Usuario adjunto a `request` tras validar el JWT. */
export interface IAuthenticatedRequestUser {
  userId: string;
  merchantId: string | null;
  storeIds: string[];
  role: UserRole;
}

/** Contexto multi-tenant derivado del usuario autenticado. */
export interface ITenantContext {
  merchantId: string | null;
  storeIds: string[];
  role: UserRole;
}
