import { ApiProperty } from "@nestjs/swagger";
import { ArrayMinSize, IsArray, IsUUID } from "class-validator";

/** Alineado con `AssignUserStoresRequestDto` (`@gym-platform/types`). */
export class AssignUserStoresDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID("4", { each: true })
  storeIds!: string[];
}
