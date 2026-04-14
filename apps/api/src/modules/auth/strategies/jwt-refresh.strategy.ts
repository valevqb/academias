import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";

import type { IAuthenticatedRequestUser } from "../../../common/interfaces/authenticated-request.interface";
import type { IJwtPayload } from "../interfaces/jwt-payload.interface";

/**
 * Valida el refresh token enviado en el body (`refreshToken`).
 * Debe usarse solo en `POST /auth/refresh` junto con `AuthGuard('jwt-refresh')`.
 */
@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, "jwt-refresh") {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromBodyField("refreshToken"),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>("JWT_REFRESH_SECRET"),
      algorithms: ["HS256"],
    });
  }

  validate(payload: IJwtPayload): IAuthenticatedRequestUser {
    return {
      userId: payload.sub,
      merchantId: payload.merchantId,
      storeIds: payload.storeIds,
      role: payload.role,
    };
  }
}
