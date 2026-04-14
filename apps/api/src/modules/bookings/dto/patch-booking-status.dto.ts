import { ApiProperty } from "@nestjs/swagger";
import { BookingStatus } from "@prisma/client";
import { IsIn } from "class-validator";

const INSTRUCTOR_STATUSES = [BookingStatus.NO_SHOW, BookingStatus.COMPLETED] as const;

/** Alineado con `PatchBookingStatusRequestDto` (`@gym-platform/types`). */
export class PatchBookingStatusDto {
  @ApiProperty({ enum: INSTRUCTOR_STATUSES })
  @IsIn([...INSTRUCTOR_STATUSES])
  status!: "NO_SHOW" | "COMPLETED";
}
