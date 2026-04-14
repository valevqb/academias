import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class RefreshTokenDto {
  @ApiProperty({
    description: "Refresh JWT emitido en login o en el último refresh",
  })
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}
