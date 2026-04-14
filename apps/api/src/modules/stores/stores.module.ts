import { Module } from "@nestjs/common";

import { PublicStoresController } from "./public-stores.controller";
import { StoresController } from "./stores.controller";
import { StoresService } from "./stores.service";

@Module({
  controllers: [StoresController, PublicStoresController],
  providers: [StoresService],
})
export class StoresModule {}
