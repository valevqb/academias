import type { IClass, IClassDetail, IClassListItem, IClassScheduleApi } from "@gym-platform/types";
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
import { Roles } from "../../common/decorators/roles.decorator";
import { TenantContext } from "../../common/decorators/tenant-context.decorator";
import type {
  IAuthenticatedRequestUser,
  ITenantContext,
} from "../../common/interfaces/authenticated-request.interface";
import { ClassesService } from "./classes.service";
import { CreateClassDto } from "./dto/create-class.dto";
import { CreateClassScheduleDto } from "./dto/create-class-schedule.dto";
import { ListClassesQueryDto } from "./dto/list-classes-query.dto";
import { UpdateClassDto } from "./dto/update-class.dto";

@ApiTags("classes")
@ApiBearerAuth()
@Controller("classes")
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Get()
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN", "INSTRUCTOR")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({
    summary: "Listar clases (instructor solo las propias; incluye nombre instructor y tienda)",
  })
  @ApiResponse({ status: 200, description: "Listado" })
  findAll(
    @Query() query: ListClassesQueryDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IClassListItem[]> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.classesService.findAll(actor, ctx, query);
  }

  @Post()
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN")
  @HttpCode(HttpStatus.CREATED)
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({
    summary: "Crear clase (instructor debe ser INSTRUCTOR y estar asignado a la tienda)",
  })
  @ApiResponse({ status: 201, description: "Clase creada" })
  @ApiResponse({ status: 400, description: "Validación de instructor/tienda" })
  create(
    @Body() dto: CreateClassDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IClass> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.classesService.create(dto, actor, ctx);
  }

  @Post(":classId/schedules")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({
    summary: "Crear horario (sin solapamiento mismo instructor y día)",
  })
  @ApiResponse({ status: 201, description: "Horario creado" })
  @ApiResponse({ status: 400, description: "Solape u horas inválidas" })
  @HttpCode(HttpStatus.CREATED)
  createSchedule(
    @Param("classId", new ParseUUIDPipe({ version: "4" })) classId: string,
    @Body() dto: CreateClassScheduleDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IClassScheduleApi> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.classesService.createSchedule(classId, dto, actor, ctx);
  }

  @Get(":classId/schedules")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN", "INSTRUCTOR")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({ summary: "Listar horarios de una clase" })
  @ApiResponse({ status: 404, description: "Clase no encontrada" })
  listSchedules(
    @Param("classId", new ParseUUIDPipe({ version: "4" })) classId: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IClassScheduleApi[]> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.classesService.listSchedules(classId, actor, ctx);
  }

  @Get(":id")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN", "INSTRUCTOR")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({ summary: "Detalle de clase con horarios" })
  @ApiResponse({ status: 404, description: "No encontrada" })
  findOne(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IClassDetail> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.classesService.findOne(id, actor, ctx);
  }

  @Patch(":id")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({ summary: "Actualizar clase (parcial)" })
  @ApiResponse({ status: 404, description: "No encontrada" })
  patch(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: UpdateClassDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IClass> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.classesService.update(id, dto, actor, ctx);
  }

  @Delete(":id")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({ summary: "Baja lógica (isActive = false)" })
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: 404, description: "No encontrada" })
  softDelete(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<IClass> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.classesService.softDelete(id, actor, ctx);
  }
}
