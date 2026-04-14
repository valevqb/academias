import type { ExecutionContext } from "@nestjs/common";
import { BadRequestException } from "@nestjs/common";
import type { Request } from "express";

import { TenantGuard } from "../../src/common/guards/tenant.guard";
import type { IAuthenticatedRequestUser } from "../../src/common/interfaces/authenticated-request.interface";

function createContext(request: Request): ExecutionContext {
  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: jest.fn(),
      getNext: jest.fn(),
    }),
  } as unknown as ExecutionContext;
}

describe("TenantGuard", () => {
  const guard = new TenantGuard();

  it("should bypass when user is not on request yet", () => {
    const req = { query: {} } as Request;
    expect(guard.canActivate(createContext(req))).toBe(true);
    expect(req.tenantContext).toBeUndefined();
  });

  it("should inject tenantContext from JWT user", () => {
    const user: IAuthenticatedRequestUser = {
      userId: "u1",
      merchantId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      storeIds: ["s1"],
      role: "MERCHANT_ADMIN",
    };
    const req = { user, query: {} } as Request;
    expect(guard.canActivate(createContext(req))).toBe(true);
    expect(req.tenantContext).toEqual({
      merchantId: user.merchantId,
      storeIds: user.storeIds,
      role: user.role,
    });
  });

  it("should allow SUPER_ADMIN to override merchantId via query", () => {
    const merchantId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const user: IAuthenticatedRequestUser = {
      userId: "admin",
      merchantId: null,
      storeIds: [],
      role: "SUPER_ADMIN",
    };
    const req = { user, query: { merchantId } } as unknown as Request;
    expect(guard.canActivate(createContext(req))).toBe(true);
    expect(req.tenantContext?.merchantId).toBe(merchantId);
    expect(req.tenantContext?.storeIds).toEqual([]);
  });

  it("should reject invalid merchantId query for SUPER_ADMIN", () => {
    const user: IAuthenticatedRequestUser = {
      userId: "admin",
      merchantId: null,
      storeIds: [],
      role: "SUPER_ADMIN",
    };
    const req = { user, query: { merchantId: "not-a-uuid" } } as unknown as Request;
    expect(() => guard.canActivate(createContext(req))).toThrow(BadRequestException);
  });
});
