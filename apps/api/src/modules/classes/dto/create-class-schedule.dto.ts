import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from "class-validator";

/** Alineado con `CreateClassScheduleRequestDto` (`@gym-platform/types`). */
export class CreateClassScheduleDto {
  @ApiProperty({ minimum: 0, maximum: 6, description: "0=domingo … 6=sábado (como Date.getUTCDay())" })
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek!: number;

  @ApiProperty({ example: "09:00" })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  startTime!: string;

  @ApiProperty({ example: "10:00" })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  endTime!: string;

  @ApiProperty({ example: "2025-01-01T00:00:00.000Z" })
  @IsISO8601()
  validFrom!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsISO8601()
  validUntil?: string;
}
