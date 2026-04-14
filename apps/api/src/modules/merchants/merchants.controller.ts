import type { IMerchant } from "@gym-platform/types";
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
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ResponseRaw } from "../../common/decorators/response-raw.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import type { IAuthenticatedRequestUser } from "../../common/interfaces/authenticated-request.interface";
import { CreateMerchantDto } from "./dto/create-merchant.dto";
import { ListMerchantsQueryDto } from "./dto/list-merchants-query.dto";
import { UpdateMerchantDto } from "./dto/update-merchant.dto";
import { UpdateMerchantStatusDto } from "./dto/update-merchant-status.dto";
import type { IListMerchantsResult } from "./merchants.service";
import { MerchantsService } from "./merchants.service";

@ApiTags("merchants")
@ApiBearerAuth()
@Controller("merchants")
export class MerchantsController {
  constructor(private readonly merchantsService: MerchantsService) {}

  @Get()
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN")
  @ResponseRaw()
  @ApiOperation({ summary: "Listar merchants (paginado y búsqueda)" })
  @ApiResponse({ status: 200, description: "Lista paginada" })
  @ApiResponse({ status: 403, description: "Sin permisos" })
  findAll(
    @Query() query: ListMerchantsQueryDto,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined
  ): Promise<IListMerchantsResult> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.merchantsService.findAllPaginated(
      query.page,
      query.limit,
      query.search,
      actor
    );
  }

  @Get(":id")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN")
  @ApiOperation({ summary: "Obtener merchant por id" })
  @ApiResponse({ status: 200, description: "Merchant encontrado" })
  @ApiResponse({ status: 403, description: "Sin acceso a este merchant" })
  @ApiResponse({ status: 404, description: "No encontrado" })
  findOne(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined
  ): Promise<IMerchant> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    return this.merchantsService.findOne(id, actor);
  }

  @Post()
  @Roles("SUPER_ADMIN")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Crear merchant" })
  @ApiResponse({ status: 201, description: "Merchant creado" })
  @ApiResponse({ status: 403, description: "Sin permisos" })
  create(@Body() dto: CreateMerchantDto): Promise<IMerchant> {
    return this.merchantsService.create(dto);
  }

  @Patch(":id")
  @Roles("SUPER_ADMIN")
  @ApiOperation({ summary: "Actualizar merchant (parcial)" })
  @ApiResponse({ status: 200, description: "Merchant actualizado" })
  @ApiResponse({ status: 404, description: "No encontrado" })
  patch(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: UpdateMerchantDto
  ): Promise<IMerchant> {
    return this.merchantsService.update(id, dto);
  }

  @Patch(":id/status")
  @Roles("SUPER_ADMIN")
  @ApiOperation({ summary: "Cambiar estado del merchant" })
  @ApiResponse({ status: 200, description: "Estado actualizado" })
  @ApiResponse({ status: 404, description: "No encontrado" })
  patchStatus(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Body() dto: UpdateMerchantStatusDto
  ): Promise<IMerchant> {
    return this.merchantsService.updateStatus(id, dto.status);
  }
}
