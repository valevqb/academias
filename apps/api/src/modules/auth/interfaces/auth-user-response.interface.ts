import type { UserRole } from "@gym-platform/types";

/** Usuario expuesto en login / refresh (sin secretos). */
export interface IAuthUserResponse {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  merchantId: string | null;
  storeIds: string[];
  avatarUrl: string;
  isActive: boolean;
}
