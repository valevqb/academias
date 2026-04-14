import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import type { IAuthenticatedRequestUser } from "../../common/interfaces/authenticated-request.interface";
import type { IAuthUserResponse } from "./interfaces/auth-user-response.interface";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { RegisterDto } from "./dto/register.dto";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Login con email y contraseña" })
  @ApiResponse({ status: 200, description: "Access token, refresh token y usuario" })
  @ApiResponse({ status: 401, description: "Credenciales inválidas" })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get("me")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Perfil del usuario autenticado (rol y datos desde la base de datos)",
  })
  @ApiResponse({ status: 200, description: "Usuario actual" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  me(
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined
  ): Promise<IAuthUserResponse> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.authService.getProfile(actor.userId);
  }

  @Post("register")
  @Roles("MERCHANT_ADMIN", "SUPER_ADMIN")
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Registrar usuario (solo MERCHANT_ADMIN o SUPER_ADMIN)",
  })
  @ApiResponse({ status: 201, description: "Usuario creado y sesión iniciada" })
  @ApiResponse({ status: 403, description: "Rol no autorizado para registro" })
  @ApiResponse({ status: 409, description: "Email ya registrado" })
  register(
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @Body() dto: RegisterDto
  ) {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.authService.register(actor, dto);
  }

  @Public()
  @UseGuards(AuthGuard("jwt-refresh"))
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Renovar tokens (rota el refresh token)" })
  @ApiResponse({ status: 200, description: "Nuevo par de tokens" })
  @ApiResponse({ status: 401, description: "Refresh token inválido o revocado" })
  refresh(
    @CurrentUser() user: IAuthenticatedRequestUser | undefined,
    @Body() dto: RefreshTokenDto
  ) {
    if (user == null) {
      throw new UnauthorizedException();
    }
    return this.authService.refreshTokens(user, dto.refreshToken);
  }

  @Public()
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Revocar refresh token en base de datos" })
  @ApiResponse({ status: 200, description: "Sesión cerrada (idempotente)" })
  async logout(
    @Body() dto: RefreshTokenDto
  ): Promise<{ success: boolean }> {
    await this.authService.logout(dto.refreshToken);
    return { success: true };
  }
}
