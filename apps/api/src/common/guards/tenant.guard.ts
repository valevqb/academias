import {
  BadRequestException,
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from "@nestjs/common";
import type { Request } from "express";

import type { IAuthenticatedRequestUser } from "../interfaces/authenticated-request.interface";

const UUID_V4_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readMerchantIdQuery(request: Request): string | undefined {
  const raw = request.query.merchantId;
  if (typeof raw === "string" && raw.trim() !== "") {
    return raw.trim();
  }
  if (Array.isArray(raw) && typeof raw[0] === "string" && raw[0].trim() !== "") {
    return raw[0].trim();
  }
  return undefined;
}

/**
 * Construye `request.tenantContext` a partir del JWT.
 * SUPER_ADMIN: `merchantId` puede ser null (acceso global).
 * SUPER_ADMIN + `?merchantId=<uuid>`: usa ese merchant como contexto de tenant.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as IAuthenticatedRequestUser | undefined;
    if (user == null) {
      return true;
    }

    let merchantId = user.merchantId;
    let storeIds = user.storeIds;

    if (user.role === "SUPER_ADMIN") {
      const queryMerchantId = readMerchantIdQuery(request);
      if (queryMerchantId != null) {
        if (!UUID_V4_RE.test(queryMerchantId)) {
          throw new BadRequestException("merchantId query must be a valid UUID");
        }
        merchantId = queryMerchantId;
        // El JWT del super admin no trae tiendas del merchant elegido; scope solo por merchant.
        storeIds = [];
      }
    }

    request.tenantContext = {
      merchantId,
      storeIds,
      role: user.role,
    };
    return true;
  }
}
