import { ApiProperty } from "@nestjs/swagger";
import { IsIn } from "class-validator";

const MERCHANT_STATUS_ADMIN = ["ACTIVE", "SUSPENDED"] as const;

/** Alineado con `UpdateMerchantStatusRequestDto` en `@gym-platform/types`. */
export class UpdateMerchantStatusDto {
  @ApiProperty({ enum: MERCHANT_STATUS_ADMIN })
  @IsIn([...MERCHANT_STATUS_ADMIN])
  status!: (typeof MERCHANT_STATUS_ADMIN)[number];
}
