import { PrismaClient, withTenantContext } from "@gym-platform/db";
import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /**
   * Cliente Prisma con aislamiento por `merchantId`.
   * `null` = sin filtro (super admin global); no usar en rutas de tenant.
   */
  forTenant(merchantId: string | null) {
    return this.$extends(withTenantContext(merchantId));
  }
}
