import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsEmail,
  IsObject,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from "class-validator";

import { StoreLandingConfigDto } from "./landing-config.dto";

/** Cuerpo de creación alineado con `CreateStoreRequestDto` (`@gym-platform/types`). */
export class CreateStoreDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  address!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  phone!: string;

  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty({ example: "America/Costa_Rica" })
  @IsString()
  @MinLength(1)
  timezone!: string;

  @ApiPropertyOptional({ type: StoreLandingConfigDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => StoreLandingConfigDto)
  landingConfig?: StoreLandingConfigDto;
}
