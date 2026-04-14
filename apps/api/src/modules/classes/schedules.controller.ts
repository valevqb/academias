import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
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

@ApiTags("schedules")
@ApiBearerAuth()
@Controller("schedules")
export class SchedulesController {
  constructor(private readonly classesService: ClassesService) {}

  @Delete(":id")
  @Roles("SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN")
  @ApiQuery({
    name: "merchantId",
    required: false,
    description: "Obligatorio para SUPER_ADMIN",
  })
  @ApiOperation({ summary: "Eliminar un horario de clase" })
  @ApiResponse({ status: 204, description: "Eliminado" })
  @ApiResponse({ status: 404, description: "No encontrado" })
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @CurrentUser() actor: IAuthenticatedRequestUser | undefined,
    @TenantContext() ctx: ITenantContext | undefined
  ): Promise<void> {
    if (actor == null) {
      throw new UnauthorizedException();
    }
    await this.classesService.deleteSchedule(id, actor, ctx);
  }
}
