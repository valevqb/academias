import type { ExecutionContext } from "@nestjs/common";
import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";

import { RoleGuard } from "../../src/common/guards/role.guard";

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

describe("RoleGuard", () => {
  let reflector: Reflector;
  let guard: RoleGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RoleGuard(reflector);
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(undefined);
  });

  it("should allow any authenticated user when no @Roles metadata", () => {
    const req = {
      user: {
        userId: "u1",
        merchantId: "m1",
        storeIds: [],
        role: "CLIENT",
      },
    } as Request;
    expect(guard.canActivate(createContext(req))).toBe(true);
  });

  it("should allow SUPER_ADMIN regardless of required roles", () => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(["MERCHANT_ADMIN"]);
    const req = {
      user: {
        userId: "admin",
        merchantId: null,
        storeIds: [],
        role: "SUPER_ADMIN",
      },
    } as Request;
    expect(guard.canActivate(createContext(req))).toBe(true);
  });

  it("should allow when user role matches @Roles", () => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(["MERCHANT_ADMIN", "CO_ADMIN"]);
    const req = {
      user: {
        userId: "u1",
        merchantId: "m1",
        storeIds: [],
        role: "CO_ADMIN",
      },
    } as Request;
    expect(guard.canActivate(createContext(req))).toBe(true);
  });

  it("should reject when user role does not match @Roles", () => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(["MERCHANT_ADMIN"]);
    const req = {
      user: {
        userId: "u1",
        merchantId: "m1",
        storeIds: [],
        role: "CLIENT",
      },
    } as Request;
    expect(() => guard.canActivate(createContext(req))).toThrow(ForbiddenException);
  });

  it("should reject when user is missing", () => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(["MERCHANT_ADMIN"]);
    const req = {} as Request;
    expect(() => guard.canActivate(createContext(req))).toThrow(UnauthorizedException);
  });
});
