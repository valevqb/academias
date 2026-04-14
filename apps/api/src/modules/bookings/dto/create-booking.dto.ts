import { ApiProperty } from "@nestjs/swagger";
import { IsUUID, Matches } from "class-validator";

/** Alineado con `CreateBookingRequestDto` (`@gym-platform/types`). */
export class CreateBookingDto {
  @ApiProperty()
  @IsUUID("4")
  classScheduleId!: string;

  @ApiProperty({ example: "2026-06-08" })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;
}
