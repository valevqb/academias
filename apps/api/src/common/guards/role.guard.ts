import type { UserRole } from "@gym-platform/types";
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";

import { ROLES_KEY } from "../constants/metadata-keys";

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()]
    );
    if (requiredRoles == null || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user;
    if (user == null) {
      throw new UnauthorizedException();
    }
    if (user.role === "SUPER_ADMIN") {
      return true;
    }
    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException(
        "No tienes permiso para esta acción. Crear organizaciones requiere el rol de super administrador en la base de datos. Si tu rol cambió, cierra sesión y vuelve a entrar.",
      );
    }
    return true;
  }
}
