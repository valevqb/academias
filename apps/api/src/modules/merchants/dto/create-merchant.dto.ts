import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";

/** Valida el cuerpo de creación alineado con `@gym-platform/types` (`CreateMerchantRequestDto`). */
export class CreateMerchantDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  plan!: string;

  @ApiPropertyOptional({ enum: ["TRIAL", "ACTIVE", "SUSPENDED"] })
  @IsOptional()
  @IsIn(["TRIAL", "ACTIVE", "SUSPENDED"])
  status?: "TRIAL" | "ACTIVE" | "SUSPENDED";

  @ApiPropertyOptional({ type: "object", additionalProperties: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === undefined || value === null) {
      return undefined;
    }
    if (typeof value !== "object" || Array.isArray(value)) {
      return undefined;
    }
    return value as Record<string, unknown>;
  })
  @IsObject()
  settings?: Record<string, unknown>;
}
