import type { IStore, IWeeklyScheduleView } from "@gym-platform/types";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UnauthorizedException,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { TenantContext } from "../../common/decorators/tenant-context.decorator";
import type {
  IAuthenticatedRequestUser,
  ITenantContext,
} from "../../common/interfaces/authenticated-request.interface";
import { CreateStoreDto } from "./dto/create-store.dto";
import { UpdateStoreDto } from "./dto/update-store.dto";
import { StoresService } from "./stores.service";

@ApiTags("stores")
@ApiBearerAuth()
@Controller("stores")
export class StoresController {
  constructor(private readonly storesService: StoresService) {}

  @Get()
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN (UUID del merchant)",
  })
  @ApiOperation({ summary: "Listar tiendas del tenant (CO_ADMIN solo las asignadas)" })
  @ApiResponse({ status: 200, description: "Listado de tiendas" })
  @ApiResponse({ status: 400, description: "Falta contexto de merchant" })
  @ApiResponse({ status: 403, description: "Sin permisos" })
  findAll(
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IStore[]> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.storesService.findAll(actor, ctx);
  }

  @Get(":storeId/weekly-schedule")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN", "INSTRUCTOR")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiQuery({
    name: "week",
    required: true,
    example: "2025-W03",
    description: "Semana ISO (YYYY-Www)",
  })
  @ApiOperation({ summary: "Vista semanal de horarios por tienda" })
  @ApiResponse({ status: 200, description: "Mapa lunes–domingo con entradas" })
  @ApiResponse({ status: 400, description: "week inválido" })
  @ApiResponse({ status: 404, description: "Tienda no encontrada" })
  getWeeklySchedule(
    @Param("storeId", new ParseUUIDPipe({ version: "4" })) storeId: string,
    @Query("week") week: string | undefined,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IWeeklyScheduleView> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    if (week == null || week.trim() === "") {
      throw new BadRequestException("Query parameter week is required (YYYY-Www)");
    }
    return this.storesService.getWeeklySchedule(storeId, week, actor, ctx);
  }

  @Get(":id")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN (UUID del merchant)",
  })
  @ApiOperation({ summary: "Obtener tienda por id (validación tenant y UserStore para CO_ADMIN)" })
  @ApiResponse({ status: 200, description: "Tienda encontrada" })
  @ApiResponse({ status: 403, description: "CO_ADMIN sin asignación a la tienda" })
  @ApiResponse({ status: 404, description: "No encontrada" })
  findOne(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IStore> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.storesService.findOne(id, actor, ctx);
  }

  @Post()
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN")
  @HttpCode(HttpStatus.CREATED)
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN (UUID del merchant)",
  })
  @ApiOperation({ summary: "Crear tienda (slug único por merchant)" })
  @ApiResponse({ status: 201, description: "Tienda creada" })
  @ApiResponse({ status: 400, description: "Falta contexto de merchant" })
  create(
    @Body() dto: CreateStoreDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IStore> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.storesService.create(dto, actor, ctx);
  }

  @Patch(":id")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN (UUID del merchant)",
  })
  @ApiOperation({ summary: "Actualizar tienda (parcial)" })
  @ApiResponse({ status: 200, description: "Tienda actualizada" })
  @ApiResponse({ status: 403, description: "CO_ADMIN sin asignación a la tienda" })
  @ApiResponse({ status: 404, description: "No encontrada" })
  patch(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: UpdateStoreDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IStore> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.storesService.update(id, dto, actor, ctx);
  }
}
