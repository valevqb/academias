import type {
  IBookingApi,
  IBookingDetailView,
  IBookingMyItem,
} from "@gym-platform/types";
import {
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
import { ResponseRaw } from "../../common/decorators/response-raw.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { TenantContext } from "../../common/decorators/tenant-context.decorator";
import type {
  IAuthenticatedRequestUser,
  ITenantContext,
} from "../../common/interfaces/authenticated-request.interface";
import type { IListBookingsResult } from "./bookings.service";
import { BookingsService } from "./bookings.service";
import { CreateBookingDto } from "./dto/create-booking.dto";
import { ListBookingsQueryDto } from "./dto/list-bookings-query.dto";
import { PatchBookingStatusDto } from "./dto/patch-booking-status.dto";

@ApiTags("bookings")
@ApiBearerAuth()
@Controller("bookings")
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get("my")
  @Roles("CLIENT")
  @ApiOperation({
    summary: "Mis reservas con datos de clase y tienda (fecha desc)",
  })
  @ApiResponse({ status: 200, description: "Reservas del cliente" })
  @ApiResponse({ status: 403, description: "Solo rol CLIENT" })
  findMy(
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined
  ): Promise<IBookingMyItem[]> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.bookingsService.findMy(actor);
  }

  @Get()
  @Roles(
    "SUPER_ADMIN",
    "MERCHANT_ADMIN",
    "CO_ADMIN",
    "INSTRUCTOR",
    "CLIENT"
  )
  @ResponseRaw()
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({
    summary:
      "Listar reservas (CLIENT solo las propias; INSTRUCTOR solo sus clases)",
  })
  @ApiResponse({ status: 200, description: "Lista paginada" })
  findAll(
    @Query() query: ListBookingsQueryDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IListBookingsResult> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.bookingsService.findAllPaginated(actor, ctx, query);
  }

  @Get(":id")
  @Roles(
    "SUPER_ADMIN",
    "MERCHANT_ADMIN",
    "CO_ADMIN",
    "INSTRUCTOR",
    "CLIENT"
  )
  @ResponseRaw()
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({ summary: "Detalle de reserva con clase, tienda y cliente" })
  @ApiResponse({ status: 404, description: "No encontrada" })
  findOneById(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IBookingDetailView> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.bookingsService.findOneById(id, actor, ctx);
  }

  @Post()
  @Roles("CLIENT")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Crear reserva (validaciones en 409 si fallan)",
  })
  @ApiResponse({ status: 201, description: "Reserva creada" })
  @ApiResponse({ status: 409, description: "Regla de negocio / cupo / duplicado" })
  create(
    @Body() dto: CreateBookingDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined
  ): Promise<IBookingApi> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.bookingsService.create(dto, actor);
  }

  @Patch(":id/cancel")
  @Roles("CLIENT", "MERCHANT_ADMIN", "CO_ADMIN", "SUPER_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({
    summary: "Cancelar reserva (no si la clase ya empezó en TZ de la tienda)",
  })
  @ApiResponse({ status: 200, description: "Reserva cancelada" })
  @ApiResponse({ status: 403, description: "Sin permiso" })
  @ApiResponse({ status: 404, description: "No encontrada" })
  @ApiResponse({ status: 409, description: "Ya empezó o estado no cancelable" })
  cancel(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IBookingApi> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.bookingsService.cancel(id, actor, ctx);
  }

  @Patch(":id/status")
  @Roles("INSTRUCTOR", "MERCHANT_ADMIN", "CO_ADMIN", "SUPER_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({
    summary: "Marcar NO_SHOW o COMPLETED (solo desde CONFIRMED)",
  })
  @ApiResponse({ status: 200, description: "Estado actualizado" })
  @ApiResponse({ status: 403, description: "Sin permiso" })
  @ApiResponse({ status: 409, description: "Estado actual no es CONFIRMED" })
  patchStatus(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: PatchBookingStatusDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IBookingApi> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.bookingsService.patchStatus(id, dto, actor, ctx);
  }
}
