import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";

import type { ITenantContext } from "../interfaces/authenticated-request.interface";

export const TenantContext = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): ITenantContext | undefined => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return request.tenantContext;
  }
);
