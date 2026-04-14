/**
 * Shim para Jest: el paquete `@gym-platform/db` publica imports con sufijo `.js` (NodeNext);
 * ts-jest no resuelve `./tenant-extension.js` → `.ts` sin este entrypoint.
 */
export {
  mergeMerchantWhere,
  shouldApplyTenantScope,
  TENANT_SCOPED_MODELS,
  withTenantContext,
} from "../../../../packages/db/src/tenant-extension";
export { Prisma, PrismaClient } from "@prisma/client";
