import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";

import type { IAuthenticatedRequestUser } from "../../../common/interfaces/authenticated-request.interface";
import { PrismaService } from "../../../common/prisma/prisma.service";
import type { IJwtPayload } from "../interfaces/jwt-payload.interface";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>("JWT_SECRET"),
      algorithms: ["HS256"],
    });
  }

  /**
   * Rol y tiendas desde la base de datos (no solo del JWT) para evitar tokens
   * desactualizados tras cambios de rol o asignaciones.
   */
  async validate(payload: IJwtPayload): Promise<IAuthenticatedRequestUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        role: true,
        merchantId: true,
        isActive: true,
        userStores: { select: { storeId: true } },
      },
    });

    if (user == null || !user.isActive) {
      throw new UnauthorizedException();
    }

    return {
      userId: user.id,
      merchantId: user.merchantId,
      storeIds: user.userStores.map((row) => row.storeId),
      role: user.role,
    };
  }
}
