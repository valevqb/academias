import type {
  IClassScheduleApi,
  IPublicStoreLandingPayload,
  IStore,
  IStoreLandingConfig,
  IWeeklyScheduleEntry,
  IWeeklyScheduleView,
  UserRole,
} from "@gym-platform/types";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { ClassSchedule, Store } from "@prisma/client";
import { MerchantStatus, Prisma } from "@prisma/client";

import type {
  IAuthenticatedRequestUser,
  ITenantContext,
} from "../../common/interfaces/authenticated-request.interface";
import { PrismaService } from "../../common/prisma/prisma.service";
import { parseIsoWeekMondayUtc } from "../../common/utils/iso-week";
import { slugify } from "../../common/utils/slugify";
import { utcDateKey } from "../classes/utils/schedule-time";
import type { CreateStoreDto } from "./dto/create-store.dto";
import type { UpdateStoreDto } from "./dto/update-store.dto";

type ITenantDb = ReturnType<PrismaService["forTenant"]>;

@Injectable()
export class StoresService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IStore[]> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    let where: Prisma.StoreWhereInput = {};

    if (actor.role === "CO_ADMIN") {
      const storeIds = await this.getAssignedStoreIds(db, actor.userId);
      if (storeIds.length === 0) {
        return [];
      }
      where = { id: { in: storeIds } };
    }

    const rows = await db.store.findMany({
      where,
      orderBy: { name: "asc" },
    });

    return rows.map((row) => this.mapToIStore(row));
  }

  async findOne(
    id: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IStore> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const row = await db.store.findFirst({ where: { id } });
    if (row == null) {
      throw new NotFoundException("Store not found");
    }

    if (actor.role === "CO_ADMIN") {
      await this.assertCoAdminStoreAccess(db, actor.userId, id);
    }

    return this.mapToIStore(row);
  }

  async create(
    dto: CreateStoreDto,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IStore> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const baseSlug = slugify(dto.name);
    const uniqueSlug = await this.resolveUniqueStoreSlug(db, baseSlug);

    const row = await db.store.create({
      data: {
        merchantId,
        name: dto.name,
        slug: uniqueSlug,
        address: dto.address,
        phone: dto.phone,
        email: dto.email,
        timezone: dto.timezone,
        ...(dto.landingConfig != null
          ? { landingConfig: dto.landingConfig as Prisma.InputJsonValue }
          : {}),
      },
    });

    return this.mapToIStore(row);
  }

  async update(
    id: string,
    dto: UpdateStoreDto,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IStore> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const existing = await db.store.findFirst({ where: { id } });
    if (existing == null) {
      throw new NotFoundException("Store not found");
    }

    if (actor.role === "CO_ADMIN") {
      await this.assertCoAdminStoreAccess(db, actor.userId, id);
    }

    const data = this.buildStoreUpdateData(dto);
    const row = await db.store.update({
      where: { id },
      data,
    });

    return this.mapToIStore(row);
  }

  async getWeeklySchedule(
    storeId: string,
    weekParam: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IWeeklyScheduleView> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const store = await db.store.findFirst({
      where: { id: storeId },
      select: { id: true },
    });
    if (store == null) {
      throw new NotFoundException("Store not found");
    }

    if (actor.role === "CO_ADMIN" || actor.role === "INSTRUCTOR") {
      await this.assertUserHasStore(db, actor.userId, storeId);
    }

    const monday = parseIsoWeekMondayUtc(weekParam);

    const schedules = await db.classSchedule.findMany({
      where: {
        storeId,
        class: { isActive: true },
      },
      include: {
        class: {
          select: {
            id: true,
            name: true,
            description: true,
            capacity: true,
            durationMinutes: true,
            instructor: { select: { id: true, name: true } },
          },
        },
      },
    });

    const dayKeys: (keyof IWeeklyScheduleView)[] = [
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
      "sunday",
    ];

    const result: IWeeklyScheduleView = {
      monday: [],
      tuesday: [],
      wednesday: [],
      thursday: [],
      friday: [],
      saturday: [],
      sunday: [],
    };

    for (let i = 0; i < 7; i++) {
      const cal = new Date(monday);
      cal.setUTCDate(monday.getUTCDate() + i);
      const dow = cal.getUTCDay();
      const key = dayKeys[i];

      const items: IWeeklyScheduleEntry[] = [];

      for (const s of schedules) {
        if (s.dayOfWeek !== dow) {
          continue;
        }
        if (!this.calendarDateInValidity(cal, s.validFrom, s.validUntil)) {
          continue;
        }
        items.push({
          schedule: this.mapScheduleRowToApi(s),
          class: {
            id: s.class.id,
            name: s.class.name,
            description: s.class.description,
            capacity: s.class.capacity,
            durationMinutes: s.class.durationMinutes,
          },
          instructor: {
            id: s.class.instructor.id,
            name: s.class.instructor.name,
          },
        });
      }

      items.sort((a, b) =>
        a.schedule.startTime.localeCompare(b.schedule.startTime)
      );
      result[key] = items;
    }

    return result;
  }

  async findPublicBySlugs(
    merchantSlug: string,
    storeSlug: string
  ): Promise<IPublicStoreLandingPayload> {
    const merchant = await this.prisma.merchant.findFirst({
      where: { slug: merchantSlug, status: MerchantStatus.ACTIVE },
    });
    if (merchant == null) {
      throw new NotFoundException("Store not found");
    }

    const store = await this.prisma.store.findFirst({
      where: {
        merchantId: merchant.id,
        slug: storeSlug,
        isActive: true,
      },
      include: {
        classes: {
          where: { isActive: true },
          orderBy: { name: "asc" },
          include: {
            instructor: { select: { name: true } },
            schedules: { orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] },
          },
        },
      },
    });

    if (store == null) {
      throw new NotFoundException("Store not found");
    }

    const landingConfig = this.parseLandingConfig(store.landingConfig);
    const showInstructors = landingConfig.showInstructors === true;

    const classes = store.classes.map((c) => ({
      name: c.name,
      description: c.description,
      capacity: c.capacity,
      durationMinutes: c.durationMinutes,
      instructorName: showInstructors ? c.instructor.name : undefined,
      schedules: c.schedules.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        validFrom: s.validFrom.toISOString(),
        validUntil: s.validUntil?.toISOString() ?? null,
      })),
    }));

    return {
      merchant: {
        name: merchant.name,
        slug: merchant.slug,
      },
      store: {
        name: store.name,
        slug: store.slug,
        timezone: store.timezone,
        landingConfig,
      },
      classes,
    };
  }

  private requireMerchantScope(
    ctx: ITenantContext | undefined,
    role: UserRole
  ): string {
    const merchantId = ctx?.merchantId;
    if (merchantId == null) {
      throw new BadRequestException(
        role === "SUPER_ADMIN"
          ? "Query parameter merchantId is required"
          : "Missing tenant merchant context"
      );
    }
    return merchantId;
  }

  private async getAssignedStoreIds(
    db: ITenantDb,
    userId: string
  ): Promise<string[]> {
    const rows = await db.userStore.findMany({
      where: { userId },
      select: { storeId: true },
    });
    return rows.map((r) => r.storeId);
  }

  private async assertCoAdminStoreAccess(
    db: ITenantDb,
    userId: string,
    storeId: string
  ): Promise<void> {
    await this.assertUserHasStore(db, userId, storeId);
  }

  private async assertUserHasStore(
    db: ITenantDb,
    userId: string,
    storeId: string
  ): Promise<void> {
    const link = await db.userStore.findFirst({
      where: { userId, storeId },
      select: { storeId: true },
    });
    if (link == null) {
      throw new ForbiddenException();
    }
  }

  private calendarDateInValidity(
    calendarDay: Date,
    validFrom: Date,
    validUntil: Date | null
  ): boolean {
    const cur = utcDateKey(calendarDay);
    const from = utcDateKey(validFrom);
    const until =
      validUntil != null ? utcDateKey(validUntil) : "9999-12-31";
    return cur >= from && cur <= until;
  }

  private mapScheduleRowToApi(row: ClassSchedule): IClassScheduleApi {
    return {
      id: row.id,
      classId: row.classId,
      storeId: row.storeId,
      merchantId: row.merchantId,
      dayOfWeek: row.dayOfWeek,
      startTime: row.startTime,
      endTime: row.endTime,
      validFrom: row.validFrom.toISOString(),
      validUntil: row.validUntil?.toISOString() ?? null,
    };
  }

  private async resolveUniqueStoreSlug(
    db: ITenantDb,
    baseSlug: string
  ): Promise<string> {
    let candidate = baseSlug;
    let suffix = 0;
    while (true) {
      const existing = await db.store.findFirst({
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

  private buildStoreUpdateData(dto: UpdateStoreDto): Prisma.StoreUpdateInput {
    const data: Prisma.StoreUpdateInput = {};
    if (dto.name != null) {
      data.name = dto.name;
    }
    if (dto.address != null) {
      data.address = dto.address;
    }
    if (dto.phone != null) {
      data.phone = dto.phone;
    }
    if (dto.email != null) {
      data.email = dto.email;
    }
    if (dto.timezone != null) {
      data.timezone = dto.timezone;
    }
    if (dto.landingConfig !== undefined) {
      data.landingConfig =
        dto.landingConfig != null
          ? (dto.landingConfig as Prisma.InputJsonValue)
          : Prisma.JsonNull;
    }
    return data;
  }

  private parseLandingConfig(value: Prisma.JsonValue): IStoreLandingConfig {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      return {};
    }
    return value as IStoreLandingConfig;
  }

  private mapToIStore(row: Store): IStore {
    return {
      id: row.id,
      merchantId: row.merchantId,
      name: row.name,
      slug: row.slug,
      address: row.address,
      phone: row.phone,
      email: row.email,
      timezone: row.timezone,
      landingConfig: this.parseLandingConfig(row.landingConfig),
      isActive: row.isActive,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
