import type {
  IMerchant,
  IPaginationMeta,
  MerchantStatus as ApiMerchantStatus,
} from "@gym-platform/types";
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Merchant } from "@prisma/client";
import { MerchantStatus, Prisma } from "@prisma/client";

import type { IAuthenticatedRequestUser } from "../../common/interfaces/authenticated-request.interface";
import { PrismaService } from "../../common/prisma/prisma.service";
import { slugify } from "../../common/utils/slugify";
import type { CreateMerchantDto } from "./dto/create-merchant.dto";
import type { UpdateMerchantDto } from "./dto/update-merchant.dto";

export interface IListMerchantsResult {
  data: IMerchant[];
  meta: IPaginationMeta;
}

@Injectable()
export class MerchantsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllPaginated(
    page: number,
    limit: number,
    search: string | undefined,
    actor: IAuthenticatedRequestUser
  ): Promise<IListMerchantsResult> {
    const safePage = Math.max(1, page ?? 1);
    const safeLimit = Math.min(100, Math.max(1, limit ?? 20));
    const skip = (safePage - 1) * safeLimit;

    const trimmed = search?.trim();
    const searchFilter: Prisma.MerchantWhereInput =
      trimmed != null && trimmed.length > 0
        ? {
            OR: [
              { name: { contains: trimmed, mode: "insensitive" } },
              { slug: { contains: trimmed, mode: "insensitive" } },
            ],
          }
        : {};

    let where: Prisma.MerchantWhereInput;
    if (actor.role === "MERCHANT_ADMIN") {
      if (actor.merchantId == null) {
        throw new ForbiddenException("Merchant context required");
      }
      where =
        trimmed != null && trimmed.length > 0
          ? { AND: [{ id: actor.merchantId }, searchFilter] }
          : { id: actor.merchantId };
    } else if (actor.role === "SUPER_ADMIN") {
      where = searchFilter;
    } else {
      throw new ForbiddenException();
    }

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.merchant.count({ where }),
      this.prisma.merchant.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: safeLimit,
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / safeLimit));

    return {
      data: rows.map((row) => this.mapToIMerchant(row)),
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: total === 0 ? 0 : totalPages,
      },
    };
  }

  async findOne(
    id: string,
    actor: IAuthenticatedRequestUser
  ): Promise<IMerchant> {
    if (actor.role === "SUPER_ADMIN") {
      const row = await this.prisma.merchant.findUnique({ where: { id } });
      if (row == null) {
        throw new NotFoundException("Merchant not found");
      }
      return this.mapToIMerchant(row);
    }

    if (actor.role === "MERCHANT_ADMIN") {
      if (actor.merchantId == null || actor.merchantId !== id) {
        throw new ForbiddenException();
      }
      const db = this.prisma.forTenant(actor.merchantId);
      const row = await db.merchant.findUnique({ where: { id } });
      if (row == null) {
        throw new NotFoundException("Merchant not found");
      }
      return this.mapToIMerchant(row);
    }

    throw new ForbiddenException();
  }

  async create(dto: CreateMerchantDto): Promise<IMerchant> {
    const baseSlug = slugify(dto.name, "merchant");
    const uniqueSlug = await this.resolveUniqueSlug(baseSlug);

    const initialStatus =
      dto.status != null ? (dto.status as MerchantStatus) : MerchantStatus.TRIAL;

    const row = await this.prisma.merchant.create({
      data: {
        name: dto.name,
        slug: uniqueSlug,
        plan: dto.plan,
        status: initialStatus,
        ...(dto.settings != null
          ? { settings: dto.settings as Prisma.InputJsonValue }
          : {}),
      },
    });

    return this.mapToIMerchant(row);
  }

  async update(id: string, dto: UpdateMerchantDto): Promise<IMerchant> {
    await this.ensureMerchantExists(id);

    const data: Prisma.MerchantUpdateInput = {};
    if (dto.name != null) {
      data.name = dto.name;
    }
    if (dto.plan != null) {
      data.plan = dto.plan;
    }
    if (dto.settings !== undefined) {
      data.settings =
        dto.settings != null
          ? (dto.settings as Prisma.InputJsonValue)
          : Prisma.JsonNull;
    }

    const row = await this.prisma.merchant.update({
      where: { id },
      data,
    });
    return this.mapToIMerchant(row);
  }

  async updateStatus(
    id: string,
    status: "ACTIVE" | "SUSPENDED"
  ): Promise<IMerchant> {
    await this.ensureMerchantExists(id);
    const row = await this.prisma.merchant.update({
      where: { id },
      data: { status: status as MerchantStatus },
    });
    return this.mapToIMerchant(row);
  }

  private async ensureMerchantExists(id: string): Promise<void> {
    const found = await this.prisma.merchant.findUnique({
      where: { id },
      select: { id: true },
    });
    if (found == null) {
      throw new NotFoundException("Merchant not found");
    }
  }

  private async resolveUniqueSlug(baseSlug: string): Promise<string> {
    let candidate = baseSlug;
    let suffix = 0;
    while (true) {
      const existing = await this.prisma.merchant.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (existing == null) {
        return candidate;
      }
      suffix += 1;
      candidate = `${baseSlug}-${suffix}`;
    }
  }

  private toSettingsRecord(value: Prisma.JsonValue): Record<string, unknown> {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      return {};
    }
    return value as Record<string, unknown>;
  }

  private mapToIMerchant(row: Merchant): IMerchant {
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      status: row.status as ApiMerchantStatus,
      plan: row.plan,
      settings: this.toSettingsRecord(row.settings),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
