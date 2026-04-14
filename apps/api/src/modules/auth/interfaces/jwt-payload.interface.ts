import type { UserRole } from "@gym-platform/types";

/** Claims del access y refresh JWT (iat/exp los añade el emisor). */
export interface IJwtPayload {
  sub: string;
  merchantId: string | null;
  storeIds: string[];
  role: UserRole;
  iat: number;
  exp: number;
}
