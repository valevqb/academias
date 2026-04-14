import { Module } from "@nestjs/common";

import { ClassesController } from "./classes.controller";
import { ClassesService } from "./classes.service";
import { SchedulesController } from "./schedules.controller";

@Module({
  controllers: [ClassesController, SchedulesController],
  providers: [ClassesService],
})
export class ClassesModule {}
