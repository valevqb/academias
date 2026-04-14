import {
  mergeMerchantWhere,
  shouldApplyTenantScope,
  TENANT_SCOPED_MODELS,
} from "@gym-platform/db";

const MID = "11111111-1111-4111-8111-111111111111";

/**
 * Contrato multi-tenant usado por `PrismaService.forTenant` + `withTenantContext`:
 * find/update/delete fusionan `merchantId` en `where`; create inyecta `merchantId` en `data`.
 */
describe("tenant extension (API contract)", () => {
  describe("find / update / delete where scoping", () => {
    it("should merge merchantId into empty where for find-style operations", () => {
      expect(mergeMerchantWhere(undefined, MID)).toEqual({ merchantId: MID });
    });

    it("should AND merchantId with existing where", () => {
      expect(mergeMerchantWhere({ status: "ACTIVE" }, MID)).toEqual({
        AND: [{ status: "ACTIVE" }, { merchantId: MID }],
      });
    });
  });

  describe("shouldApplyTenantScope", () => {
    it("should not apply scope when merchantId is null", () => {
      expect(shouldApplyTenantScope("Booking", null)).toBe(false);
    });

    it("should not apply scope to Merchant model", () => {
      expect(shouldApplyTenantScope("Merchant", MID)).toBe(false);
    });

    it("should apply scope to tenant models used by API", () => {
      expect(shouldApplyTenantScope("Booking", MID)).toBe(true);
      expect(shouldApplyTenantScope("Store", MID)).toBe(true);
    });
  });

  describe("TENANT_SCOPED_MODELS", () => {
    it("should include models the bookings API queries through forTenant", () => {
      expect(TENANT_SCOPED_MODELS.has("Booking")).toBe(true);
      expect(TENANT_SCOPED_MODELS.has("ClassSchedule")).toBe(true);
    });
  });
});
