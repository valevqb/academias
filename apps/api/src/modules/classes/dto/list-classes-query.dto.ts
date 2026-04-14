import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsBoolean, IsOptional, IsUUID } from "class-validator";

export class ListClassesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID("4")
  storeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID("4")
  instructorId?: string;

  @ApiPropertyOptional({
    description: "Si es true solo activas; si false solo inactivas; omitido = todas",
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === "true") {
      return true;
    }
    if (value === "false") {
      return false;
    }
    return undefined;
  })
  @IsBoolean()
  active?: boolean;
}
