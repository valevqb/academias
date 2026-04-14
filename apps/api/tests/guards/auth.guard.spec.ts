import {
  type ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

import { JwtAuthGuard } from "../../src/common/guards/auth.guard";

function createContext(): ExecutionContext {
  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: jest.fn(),
      getResponse: jest.fn(),
      getNext: jest.fn(),
    }),
  } as unknown as ExecutionContext;
}

describe("JwtAuthGuard", () => {
  let reflector: Reflector;
  let guard: JwtAuthGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new JwtAuthGuard(reflector);
    jest.restoreAllMocks();
  });

  it("should allow access when route is marked @Public()", () => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(true);
    const canActivate = guard.canActivate(createContext());
    expect(canActivate).toBe(true);
  });

  it("should delegate to passport JwtAuthGuard parent when route is not public", () => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(false);
    const parentProto = Object.getPrototypeOf(JwtAuthGuard.prototype) as {
      canActivate: (c: ExecutionContext) => boolean | Promise<boolean>;
    };
    const passportSpy = jest
      .spyOn(parentProto, "canActivate")
      .mockReturnValue(true);
    const ctx = createContext();
    const result = guard.canActivate(ctx);
    expect(passportSpy).toHaveBeenCalledWith(ctx);
    expect(result).toBe(true);
  });

  it("should accept valid user from passport via handleRequest", () => {
    const user = { userId: "u1", role: "CLIENT" };
    expect(guard.handleRequest(undefined, user, undefined)).toBe(user);
  });

  it("should reject when no token / user is missing", () => {
    expect(() => guard.handleRequest(undefined, null, undefined)).toThrow(
      UnauthorizedException,
    );
  });
});
