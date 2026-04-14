import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

import { Public } from "../../common/decorators/public.decorator";
import { ResponseRaw } from "../../common/decorators/response-raw.decorator";

@ApiTags("health")
@Public()
@ResponseRaw()
@Controller("health")
export class HealthController {
  @Get()
  @ApiOperation({ summary: "Health check" })
  getHealth(): { status: string; timestamp: string } {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
    };
  }
}
