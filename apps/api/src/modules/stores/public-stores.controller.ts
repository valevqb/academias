import type { IPublicStoreLandingPayload } from "@gym-platform/types";
import { Controller, Get, Param } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";

import { Public } from "../../common/decorators/public.decorator";
import { StoresService } from "./stores.service";

@ApiTags("public-stores")
@Controller("public/stores")
export class PublicStoresController {
  constructor(private readonly storesService: StoresService) {}

  @Public()
  @Get(":merchantSlug/:storeSlug")
  @ApiOperation({
    summary: "Landing pública: tienda por slugs (sin IDs internos ni emails de admin)",
  })
  @ApiResponse({ status: 200, description: "Datos públicos de la tienda y clases activas" })
  @ApiResponse({ status: 404, description: "Merchant o tienda no encontrados o inactivos" })
  getPublicStore(
    @Param("merchantSlug") merchantSlug: string,
    @Param("storeSlug") storeSlug: string
  ): Promise<IPublicStoreLandingPayload> {
    return this.storesService.findPublicBySlugs(
      merchantSlug.trim(),
      storeSlug.trim()
    );
  }
}
