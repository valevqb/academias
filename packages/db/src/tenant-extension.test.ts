import { describe, expect, it } from "vitest";

import {
  mergeMerchantWhere,
  shouldApplyTenantScope,
  TENANT_SCOPED_MODELS,
  withTenantContext,
} from "./tenant-extension.js";

const MID = "11111111-1111-4111-8111-111111111111";

describe("mergeMerchantWhere", () => {
  it("should use only merchantId when where is undefined", () => {
    expect(mergeMerchantWhere(undefined, MID)).toEqual({ merchantId: MID });
  });

  it("should use only merchantId when where is empty", () => {
    expect(mergeMerchantWhere({}, MID)).toEqual({ merchantId: MID });
  });

  it("should AND existing where with merchantId", () => {
    expect(mergeMerchantWhere({ isActive: true }, MID)).toEqual({
      AND: [{ isActive: true }, { merchantId: MID }],
    });
  });
});

describe("shouldApplyTenantScope", () => {
  it("should be false when merchantId is null (super admin global)", () => {
    expect(shouldApplyTenantScope("Store", null)).toBe(false);
  });

  it("should be false for Merchant model", () => {
    expect(shouldApplyTenantScope("Merchant", MID)).toBe(false);
  });

  it("should be false for models without merchantId field", () => {
    expect(shouldApplyTenantScope("RefreshToken", MID)).toBe(false);
  });

  it("should be true for tenant-scoped models", () => {
    expect(shouldApplyTenantScope("Store", MID)).toBe(true);
    expect(shouldApplyTenantScope("User", MID)).toBe(true);
  });
});

describe("TENANT_SCOPED_MODELS", () => {
  it("should list every schema model with merchantId except Merchant", () => {
    expect(TENANT_SCOPED_MODELS.has("Merchant")).toBe(false);
    expect(TENANT_SCOPED_MODELS.has("RefreshToken")).toBe(false);
    expect(TENANT_SCOPED_MODELS.has("Store")).toBe(true);
    expect(TENANT_SCOPED_MODELS.has("Booking")).toBe(true);
  });
});

describe("withTenantContext (integration)", () => {
  it.skipIf(!process.env.DATABASE_URL)(
    "merchant A cannot list stores of merchant B; null tenant sees all",
    async () => {
      const { PrismaClient } = await import("@prisma/client");
      const prisma = new PrismaClient();
      const suffix = Date.now().toString(36);
      const slugA = `sa-${suffix}`;
      const slugB = `sb-${suffix}`;
      const mA = await prisma.merchant.create({
        data: {
          name: `TA ${suffix}`,
          slug: `ta-${suffix}`,
          status: "ACTIVE",
          plan: "test",
        },
      });
      const mB = await prisma.merchant.create({
        data: {
          name: `TB ${suffix}`,
          slug: `tb-${suffix}`,
          status: "ACTIVE",
          plan: "test",
        },
      });
      await prisma.store.create({
        data: {
          merchantId: mA.id,
          name: "S A",
          slug: slugA,
          address: "a",
          phone: "1",
          email: "a@test.dev",
          timezone: "UTC",
        },
      });
      await prisma.store.create({
        data: {
          merchantId: mB.id,
          name: "S B",
          slug: slugB,
          address: "b",
          phone: "1",
          email: "b@test.dev",
          timezone: "UTC",
        },
      });

      const dbA = prisma.$extends(withTenantContext(mA.id));
      const dbB = prisma.$extends(withTenantContext(mB.id));
      const dbGlobal = prisma.$extends(withTenantContext(null));

      const storesA = await dbA.store.findMany();
      const storesB = await dbB.store.findMany();
      const allStores = await dbGlobal.store.findMany({
        where: { slug: { in: [slugA, slugB] } },
      });

      expect(storesA.every((s) => s.merchantId === mA.id)).toBe(true);
      expect(storesB.every((s) => s.merchantId === mB.id)).toBe(true);
      expect(storesA.some((s) => s.merchantId === mB.id)).toBe(false);
      expect(allStores).toHaveLength(2);

      const created = await dbA.store.create({
        data: {
          name: "Injected",
          slug: `inj-${suffix}`,
          address: "x",
          phone: "1",
          email: "x@test.dev",
          timezone: "UTC",
        },
      });
      expect(created.merchantId).toBe(mA.id);

      await prisma.store.deleteMany({
        where: { merchantId: { in: [mA.id, mB.id] } },
      });
      await prisma.merchant.deleteMany({
        where: { id: { in: [mA.id, mB.id] } },
      });
      await prisma.$disconnect();
    }
  );
});
