import { Prisma } from "@prisma/client";

/**
 * Modelos con campo escalar `merchantId` que deben aislarse por tenant.
 * `Merchant` se excluye explícitamente en la lógica.
 * `RefreshToken` no tiene `merchantId` — no se incluye.
 */
export const TENANT_SCOPED_MODELS = new Set<string>([
  "Store",
  "User",
  "UserStore",
  "Class",
  "ClassSchedule",
  "Booking",
]);

/** Operaciones cuyo `args` incluye `where` y deben restringirse por merchant. */
const WHERE_OPERATIONS = new Set([
  "findMany",
  "findFirst",
  "findFirstOrThrow",
  "findUnique",
  "findUniqueOrThrow",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "delete",
  "deleteMany",
]);

export function mergeMerchantWhere(
  where: Record<string, unknown> | undefined,
  merchantId: string
): Record<string, unknown> {
  if (where == null) {
    return { merchantId };
  }
  if (Object.keys(where).length === 0) {
    return { merchantId };
  }
  return { AND: [where, { merchantId }] };
}

export function shouldApplyTenantScope(
  model: string,
  merchantId: string | null
): boolean {
  return (
    merchantId != null &&
    model !== "Merchant" &&
    TENANT_SCOPED_MODELS.has(model)
  );
}

function applyWhereArg(
  args: Record<string, unknown>,
  merchantId: string
): void {
  args.where = mergeMerchantWhere(
    args.where as Record<string, unknown> | undefined,
    merchantId
  );
}

function applyCreateData(
  args: Record<string, unknown>,
  merchantId: string
): void {
  const data = args.data;
  if (data == null) {
    args.data = { merchantId };
    return;
  }
  if (Array.isArray(data)) {
    args.data = data.map((row) => ({
      ...(row as Record<string, unknown>),
      merchantId,
    }));
    return;
  }
  args.data = { ...(data as Record<string, unknown>), merchantId };
}

/**
 * Extensión Prisma: filtra e inyecta `merchantId` por modelo.
 * Si `merchantId` es `null` (p. ej. super admin sin contexto), no modifica queries.
 */
export function withTenantContext(merchantId: string | null) {
  return Prisma.defineExtension({
    name: "withTenantContext",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!shouldApplyTenantScope(model, merchantId)) {
            return query(args);
          }

          const mId = merchantId as string;
          const argObj = args as Record<string, unknown>;

          if (WHERE_OPERATIONS.has(operation)) {
            applyWhereArg(argObj, mId);
            return query(args);
          }

          if (
            operation === "create" ||
            operation === "createMany" ||
            operation === "createManyAndReturn"
          ) {
            applyCreateData(argObj, mId);
            return query(args);
          }

          if (operation === "upsert") {
            applyWhereArg(argObj, mId);
            const create = argObj.create as Record<string, unknown> | undefined;
            if (create != null) {
              argObj.create = { ...create, merchantId: mId };
            }
            return query(args);
          }

          return query(args);
        },
      },
    },
  });
}
