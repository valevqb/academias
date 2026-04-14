import { createHash } from "node:crypto";

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { UserRole } from "@prisma/client";
import * as bcrypt from "bcrypt";
import type { SignOptions } from "jsonwebtoken";

import { BCRYPT_ROUNDS } from "../../common/constants/bcrypt-rounds";
import type { IAuthenticatedRequestUser } from "../../common/interfaces/authenticated-request.interface";
import { PrismaService } from "../../common/prisma/prisma.service";
import type { LoginDto } from "./dto/login.dto";
import type { RegisterDto } from "./dto/register.dto";
import type { IAuthUserResponse } from "./interfaces/auth-user-response.interface";
import type { IJwtPayload } from "./interfaces/jwt-payload.interface";

export interface IAuthTokensPayload {
  accessToken: string;
  refreshToken: string;
  user: IAuthUserResponse;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService
  ) {}

  async getProfile(userId: string): Promise<IAuthUserResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { userStores: { select: { storeId: true } } },
    });
    if (user == null || !user.isActive) {
      throw new UnauthorizedException();
    }
    const storeIds = user.userStores.map((row) => row.storeId);
    return this.mapUserToResponse(user, storeIds);
  }

  async login(dto: LoginDto): Promise<IAuthTokensPayload> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
      include: {
        userStores: { select: { storeId: true } },
      },
    });

    if (user == null || !user.isActive) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const passwordOk = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordOk) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const storeIds = user.userStores.map((row) => row.storeId);
    const { accessToken, refreshToken } = this.signTokenPair(user, storeIds);
    await this.persistRefreshToken(user.id, refreshToken);

    return {
      accessToken,
      refreshToken,
      user: this.mapUserToResponse(user, storeIds),
    };
  }

  async register(
    actor: IAuthenticatedRequestUser,
    dto: RegisterDto
  ): Promise<IAuthTokensPayload> {
    this.assertRegisterRolePolicy(actor, dto);

    const merchantId = this.resolveRegisterMerchantId(actor, dto);

    if (dto.storeIds != null && dto.storeIds.length > 0) {
      if (merchantId == null) {
        throw new BadRequestException(
          "storeIds require a merchantId for the new user"
        );
      }
      await this.assertStoresBelongToMerchant(merchantId, dto.storeIds);
    }

    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing != null) {
      throw new ConflictException("Email already registered");
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          name: dto.name,
          role: dto.role,
          merchantId,
          avatarUrl: "",
        },
      });

      if (dto.storeIds != null && dto.storeIds.length > 0 && merchantId != null) {
        await tx.userStore.createMany({
          data: dto.storeIds.map((storeId) => ({
            userId: created.id,
            storeId,
            merchantId,
          })),
        });
      }

      return tx.user.findUniqueOrThrow({
        where: { id: created.id },
        include: { userStores: { select: { storeId: true } } },
      });
    });

    const storeIds = user.userStores.map((row) => row.storeId);
    const { accessToken, refreshToken } = this.signTokenPair(user, storeIds);
    await this.persistRefreshToken(user.id, refreshToken);

    return {
      accessToken,
      refreshToken,
      user: this.mapUserToResponse(user, storeIds),
    };
  }

  async refreshTokens(
    sessionUser: IAuthenticatedRequestUser,
    refreshToken: string
  ): Promise<IAuthTokensPayload> {
    const oldHash = this.hashRefreshToken(refreshToken);

    const user = await this.prisma.user.findUnique({
      where: { id: sessionUser.userId },
      include: { userStores: { select: { storeId: true } } },
    });

    if (user == null || !user.isActive) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const storeIds = user.userStores.map((row) => row.storeId);
    const { accessToken, refreshToken: newRefresh } = this.signTokenPair(
      user,
      storeIds
    );
    const newHash = this.hashRefreshToken(newRefresh);
    const expiresAt = this.decodeRefreshExpiry(newRefresh);

    await this.prisma.$transaction(async (tx) => {
      const row = await tx.refreshToken.findFirst({
        where: {
          userId: user.id,
          tokenHash: oldHash,
          isRevoked: false,
          expiresAt: { gt: new Date() },
        },
      });

      if (row == null) {
        throw new UnauthorizedException("Invalid refresh token");
      }

      await tx.refreshToken.update({
        where: { id: row.id },
        data: { isRevoked: true },
      });

      await tx.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: newHash,
          expiresAt,
        },
      });
    });

    return {
      accessToken,
      refreshToken: newRefresh,
      user: this.mapUserToResponse(user, storeIds),
    };
  }

  async logout(refreshToken: string): Promise<void> {
    const hash = this.hashRefreshToken(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: hash, isRevoked: false },
      data: { isRevoked: true },
    });
  }

  private hashRefreshToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private decodeRefreshExpiry(refreshToken: string): Date {
    const decoded = this.jwtService.decode(refreshToken) as
      | Pick<IJwtPayload, "exp">
      | null;
    if (decoded?.exp == null) {
      throw new InternalServerErrorException("Invalid refresh token encoding");
    }
    return new Date(decoded.exp * 1000);
  }

  private signTokenPair(
    user: {
      id: string;
      merchantId: string | null;
      role: UserRole;
    },
    storeIds: string[]
  ): { accessToken: string; refreshToken: string } {
    const payload: Omit<IJwtPayload, "iat" | "exp"> = {
      sub: user.id,
      merchantId: user.merchantId,
      storeIds,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      algorithm: "HS256",
    });

    const refreshSecret = this.config.getOrThrow<string>("JWT_REFRESH_SECRET");
    const refreshExpires = (this.config.get<string>("JWT_REFRESH_EXPIRES_IN") ??
      "7d") as NonNullable<SignOptions["expiresIn"]>;

    const refreshToken = this.jwtService.sign(payload, {
      secret: refreshSecret,
      expiresIn: refreshExpires,
      algorithm: "HS256",
    });

    return { accessToken, refreshToken };
  }

  private async persistRefreshToken(
    userId: string,
    refreshToken: string
  ): Promise<void> {
    const tokenHash = this.hashRefreshToken(refreshToken);
    const expiresAt = this.decodeRefreshExpiry(refreshToken);
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  }

  private mapUserToResponse(
    user: {
      id: string;
      email: string;
      name: string;
      role: UserRole;
      merchantId: string | null;
      avatarUrl: string;
      isActive: boolean;
    },
    storeIds: string[]
  ): IAuthUserResponse {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      merchantId: user.merchantId,
      storeIds,
      avatarUrl: user.avatarUrl,
      isActive: user.isActive,
    };
  }

  private assertRegisterRolePolicy(
    actor: IAuthenticatedRequestUser,
    dto: RegisterDto
  ): void {
    if (actor.role === "MERCHANT_ADMIN") {
      if (
        dto.role === UserRole.SUPER_ADMIN ||
        dto.role === UserRole.MERCHANT_ADMIN
      ) {
        throw new ForbiddenException("Cannot register this role");
      }
    }
  }

  private resolveRegisterMerchantId(
    actor: IAuthenticatedRequestUser,
    dto: RegisterDto
  ): string | null {
    if (actor.role === "MERCHANT_ADMIN") {
      if (actor.merchantId == null) {
        throw new ForbiddenException("Merchant context required");
      }
      return actor.merchantId;
    }

    if (actor.role === "SUPER_ADMIN") {
      if (dto.role === UserRole.SUPER_ADMIN) {
        return null;
      }
      if (dto.merchantId == null || dto.merchantId === "") {
        throw new BadRequestException(
          "merchantId is required when registering non-super-admin users"
        );
      }
      return dto.merchantId;
    }

    throw new ForbiddenException();
  }

  private async assertStoresBelongToMerchant(
    merchantId: string,
    storeIds: string[]
  ): Promise<void> {
    const count = await this.prisma.store.count({
      where: {
        merchantId,
        id: { in: storeIds },
      },
    });
    if (count !== storeIds.length) {
      throw new BadRequestException(
        "One or more stores do not belong to the merchant"
      );
    }
  }
}
