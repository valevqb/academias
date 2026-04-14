import type { IUser } from "@gym-platform/types";
import {
  Body,
  Controller,
  Delete,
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
import { AssignUserStoresDto } from "./dto/assign-user-stores.dto";
import { CreateUserDto } from "./dto/create-user.dto";
import { ListUsersQueryDto } from "./dto/list-users-query.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import type { IListUsersResult } from "./users.service";
import { UsersService } from "./users.service";

@ApiTags("users")
@ApiBearerAuth()
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN")
  @ResponseRaw()
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN (UUID del merchant)",
  })
  @ApiOperation({
    summary: "Listar usuarios del tenant (paginado, filtros, con tiendas asignadas)",
  })
  @ApiResponse({ status: 200, description: "Lista paginada" })
  @ApiResponse({ status: 400, description: "Falta merchantId para super admin" })
  findAll(
    @Query() query: ListUsersQueryDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IListUsersResult> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.usersService.findAllPaginated(actor, ctx, query);
  }

  @Post()
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN")
  @HttpCode(HttpStatus.CREATED)
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN al crear usuarios de tenant",
  })
  @ApiOperation({ summary: "Crear usuario (bcrypt 12, email único global)" })
  @ApiResponse({ status: 201, description: "Usuario creado (sin passwordHash)" })
  @ApiResponse({ status: 403, description: "Rol no permitido para el actor" })
  @ApiResponse({ status: 409, description: "Email ya registrado" })
  create(
    @Body() dto: CreateUserDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IUser> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.usersService.create(dto, actor, ctx);
  }

  @Post(":id/stores")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({ summary: "Asignar tiendas al usuario (todas del mismo merchant)" })
  @ApiResponse({ status: 200, description: "Usuario actualizado con storeIds" })
  @ApiResponse({ status: 400, description: "Tiendas inválidas para el merchant" })
  @ApiResponse({ status: 404, description: "Usuario no encontrado" })
  assignStores(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() body: AssignUserStoresDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IUser> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.usersService.assignStores(id, body, actor, ctx);
  }

  @Delete(":id/stores/:storeId")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({ summary: "Quitar asignación de una tienda" })
  @ApiResponse({ status: 200, description: "Usuario actualizado" })
  @ApiResponse({ status: 404, description: "Usuario o asignación no encontrada" })
  removeStore(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Param("storeId", new ParseUUIDPipe({ version: "4" })) storeId: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IUser> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.usersService.removeStoreAssignment(id, storeId, actor, ctx);
  }

  @Get(":id")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({ summary: "Obtener usuario por id (ámbito tenant)" })
  @ApiResponse({ status: 404, description: "No encontrado" })
  findOne(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IUser> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.usersService.findOne(id, actor, ctx);
  }

  @Patch(":id")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({
    summary: "Actualizar usuario (solo super admin puede asignar rol MERCHANT_ADMIN / SUPER_ADMIN)",
  })
  @ApiResponse({ status: 403, description: "Escalación de rol no permitida" })
  @ApiResponse({ status: 404, description: "No encontrado" })
  @ApiResponse({ status: 409, description: "Email duplicado" })
  patch(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IUser> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.usersService.update(id, dto, actor, ctx);
  }

  @Delete(":id")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({ summary: "Baja lógica (isActive = false)" })
  @ApiResponse({ status: 400, description: "No puede desactivarse a sí mismo" })
  @ApiResponse({ status: 404, description: "No encontrado" })
  @HttpCode(HttpStatus.OK)
  softDelete(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IUser> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.usersService.softDelete(id, actor, ctx);
  }
}
