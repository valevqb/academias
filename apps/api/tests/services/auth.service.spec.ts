import { UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { UserRole } from "@prisma/client";
import * as bcrypt from "bcrypt";

import type { IAuthenticatedRequestUser } from "../../src/common/interfaces/authenticated-request.interface";
import { PrismaService } from "../../src/common/prisma/prisma.service";
import { AuthService } from "../../src/modules/auth/auth.service";

jest.mock("bcrypt", () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe("AuthService", () => {
  let service: AuthService;
  let prisma: {
    user: { findUnique: jest.Mock };
    refreshToken: {
      findFirst: jest.Mock;
      update: jest.Mock;
      create: jest.Mock;
      updateMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let jwtService: { sign: jest.Mock; decode: jest.Mock };
  let config: { get: jest.Mock; getOrThrow: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma = {
      user: { findUnique: jest.fn() },
      refreshToken: {
        findFirst: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
        updateMany: jest.fn(),
      },
      $transaction: jest.fn(),
    };
    jwtService = {
      sign: jest.fn().mockReturnValue("signed.jwt.token"),
      decode: jest.fn().mockReturnValue({ exp: Math.floor(Date.now() / 1000) + 3600 }),
    };
    config = {
      get: jest.fn().mockImplementation((key: string) =>
        key === "JWT_REFRESH_EXPIRES_IN" ? "7d" : undefined,
      ),
      getOrThrow: jest.fn().mockReturnValue("refresh-secret"),
    };
    service = new AuthService(
      prisma as unknown as PrismaService,
      jwtService as unknown as JwtService,
      config as unknown as ConfigService,
    );
  });

  describe("login", () => {
    it("should reject when credentials are incorrect", async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: "u1",
        email: "a@test.dev",
        passwordHash: "hash",
        name: "A",
        role: UserRole.CLIENT,
        merchantId: "m1",
        avatarUrl: "",
        isActive: true,
        userStores: [],
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ email: "a@test.dev", password: "wrong" }),
      ).rejects.toThrow(UnauthorizedException);
      await expect(
        service.login({ email: "a@test.dev", password: "wrong" }),
      ).rejects.toThrow("Invalid credentials");
    });

    it("should reject when user does not exist", async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: "ghost@test.dev", password: "x" }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe("refreshTokens", () => {
    const sessionUser: IAuthenticatedRequestUser = {
      userId: "u1",
      merchantId: "m1",
      storeIds: [],
      role: "CLIENT",
    };

    it("should reject when refresh token row is not found", async () => {
      jwtService.sign
        .mockReturnValueOnce("access-token")
        .mockReturnValueOnce("refresh-token");
      prisma.user.findUnique.mockResolvedValue({
        id: "u1",
        email: "a@test.dev",
        name: "A",
        role: UserRole.CLIENT,
        merchantId: "m1",
        avatarUrl: "",
        isActive: true,
        userStores: [],
      });
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = {
          refreshToken: {
            findFirst: jest.fn().mockResolvedValue(null),
          },
        };
        return fn(tx);
      });

      await expect(
        service.refreshTokens(sessionUser, "any-refresh-token"),
      ).rejects.toThrow(UnauthorizedException);
      await expect(
        service.refreshTokens(sessionUser, "any-refresh-token"),
      ).rejects.toThrow("Invalid refresh token");
    });
  });

  describe("logout", () => {
    it("should revoke refresh tokens by hash", async () => {
      prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });

      await service.logout("refresh-token-value");

      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isRevoked: false }),
          data: { isRevoked: true },
        }),
      );
    });
  });
});
