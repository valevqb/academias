import type {
  IClass,
  IClassDetail,
  IClassListItem,
  IClassScheduleApi,
  UserRole as ApiUserRole,
} from "@gym-platform/types";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Class, ClassSchedule } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { UserRole } from "@prisma/client";

import type {
  IAuthenticatedRequestUser,
  ITenantContext,
} from "../../common/interfaces/authenticated-request.interface";
import { PrismaService } from "../../common/prisma/prisma.service";
import type { CreateClassDto } from "./dto/create-class.dto";
import type { CreateClassScheduleDto } from "./dto/create-class-schedule.dto";
import type { ListClassesQueryDto } from "./dto/list-classes-query.dto";
import type { UpdateClassDto } from "./dto/update-class.dto";
import {
  timeIntervalsOverlapMinutes,
  timeToMinutes,
  validityRangesOverlap,
} from "./utils/schedule-time";

type ClassListRow = Class & {
  instructor: { name: string };
  store: { name: string };
};

@Injectable()
export class ClassesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined,
    query: ListClassesQueryDto
  ): Promise<IClassListItem[]> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const coAdminStoreIds =
      actor.role === "CO_ADMIN"
        ? await this.getAssignedStoreIds(db, actor.userId)
        : null;

    const where = this.buildClassListWhere(actor, query, coAdminStoreIds);

    const rows = await db.class.findMany({
      where,
      orderBy: { name: "asc" },
      include: {
        instructor: { select: { name: true } },
        store: { select: { name: true } },
        _count: { select: { schedules: true } },
      },
    });

    return rows.map((row) => {
      const item = this.mapClassListItem(row);
      return {
        ...item,
        schedulesCount: row._count.schedules,
      };
    });
  }

  async findOne(
    id: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IClassDetail> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const row = await db.class.findFirst({
      where: { id },
      include: {
        schedules: {
          orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
        },
      },
    });
    if (row == null) {
      throw new NotFoundException("Class not found");
    }

    await this.assertClassReadable(actor, db, row);

    return this.mapClassDetail(row);
  }

  async create(
    dto: CreateClassDto,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IClass> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    await this.assertStoreInTenant(db, dto.storeId);
    await this.assertInstructorAssignedToStore(
      db,
      dto.instructorId,
      dto.storeId
    );

    const created = await db.class.create({
      data: {
        merchantId,
        storeId: dto.storeId,
        instructorId: dto.instructorId,
        name: dto.name,
        description: dto.description ?? "",
        capacity: dto.capacity,
        durationMinutes: dto.durationMinutes,
      },
    });

    return this.mapClassBase(created);
  }

  async update(
    id: string,
    dto: UpdateClassDto,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IClass> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const existing = await db.class.findFirst({ where: { id } });
    if (existing == null) {
      throw new NotFoundException("Class not found");
    }

    const nextStoreId = dto.storeId ?? existing.storeId;
    const nextInstructorId = dto.instructorId ?? existing.instructorId;

    if (dto.storeId != null) {
      await this.assertStoreInTenant(db, dto.storeId);
    }
    if (dto.instructorId != null || dto.storeId != null) {
      await this.assertInstructorAssignedToStore(
        db,
        nextInstructorId,
        nextStoreId
      );
    }

    const data: Prisma.ClassUncheckedUpdateInput = {
      ...(dto.name != null ? { name: dto.name } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.capacity != null ? { capacity: dto.capacity } : {}),
      ...(dto.durationMinutes != null
        ? { durationMinutes: dto.durationMinutes }
        : {}),
      ...(dto.storeId != null ? { storeId: dto.storeId } : {}),
      ...(dto.instructorId != null ? { instructorId: dto.instructorId } : {}),
    };

    if (Object.keys(data).length === 0) {
      return this.mapClassBase(existing);
    }

    const row = await db.class.update({
      where: { id },
      data,
    });

    return this.mapClassBase(row);
  }

  async softDelete(
    id: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IClass> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const existing = await db.class.findFirst({ where: { id } });
    if (existing == null) {
      throw new NotFoundException("Class not found");
    }

    const row = await db.class.update({
      where: { id },
      data: { isActive: false },
    });

    return this.mapClassBase(row);
  }

  async listSchedules(
    classId: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IClassScheduleApi[]> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const klass = await db.class.findFirst({
      where: { id: classId },
      include: { schedules: true },
    });
    if (klass == null) {
      throw new NotFoundException("Class not found");
    }

    await this.assertClassReadable(actor, db, klass);

    return klass.schedules
      .slice()
      .sort(
        (a, b) =>
          a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)
      )
      .map((s) => this.mapSchedule(s));
  }

  async createSchedule(
    classId: string,
    dto: CreateClassScheduleDto,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IClassScheduleApi> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const klass = await db.class.findFirst({ where: { id: classId } });
    if (klass == null) {
      throw new NotFoundException("Class not found");
    }

    const startM = timeToMinutes(dto.startTime);
    const endM = timeToMinutes(dto.endTime);
    if (endM <= startM) {
      throw new BadRequestException("endTime must be after startTime");
    }

    const validFrom = new Date(dto.validFrom);
    const validUntil =
      dto.validUntil != null && dto.validUntil !== ""
        ? new Date(dto.validUntil)
        : null;

    await this.assertNoInstructorScheduleOverlap(
      db,
      klass.instructorId,
      dto.dayOfWeek,
      startM,
      endM,
      validFrom,
      validUntil
    );

    const row = await db.classSchedule.create({
      data: {
        merchantId,
        storeId: klass.storeId,
        classId: klass.id,
        dayOfWeek: dto.dayOfWeek,
        startTime: dto.startTime,
        endTime: dto.endTime,
        validFrom,
        validUntil,
      },
    });

    return this.mapSchedule(row);
  }

  async deleteSchedule(
    scheduleId: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<void> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const row = await db.classSchedule.findFirst({
      where: { id: scheduleId },
      select: { id: true },
    });
    if (row == null) {
      throw new NotFoundException("Schedule not found");
    }

    await db.classSchedule.delete({ where: { id: scheduleId } });
  }

  private requireMerchantScope(
    ctx: ITenantContext | undefined,
    role: ApiUserRole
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
    db: ReturnType<PrismaService["forTenant"]>,
    userId: string
  ): Promise<string[]> {
    const rows = await db.userStore.findMany({
      where: { userId },
      select: { storeId: true },
    });
    return rows.map((r) => r.storeId);
  }

  private buildClassListWhere(
    actor: IAuthenticatedRequestUser,
    query: ListClassesQueryDto,
    coAdminStoreIds: string[] | null
  ): Prisma.ClassWhereInput {
    const where: Prisma.ClassWhereInput = {};

    if (query.active === true) {
      where.isActive = true;
    } else if (query.active === false) {
      where.isActive = false;
    }

    if (actor.role === "CO_ADMIN" && coAdminStoreIds != null) {
      if (coAdminStoreIds.length === 0) {
        return { id: { in: [] } };
      }
      if (query.storeId != null) {
        if (!coAdminStoreIds.includes(query.storeId)) {
          return { id: { in: [] } };
        }
        where.storeId = query.storeId;
      } else {
        where.storeId = { in: coAdminStoreIds };
      }
    } else if (query.storeId != null) {
      where.storeId = query.storeId;
    }

    if (actor.role === "INSTRUCTOR") {
      where.instructorId = actor.userId;
    } else if (query.instructorId != null) {
      where.instructorId = query.instructorId;
    }

    return where;
  }

  private async assertClassReadable(
    actor: IAuthenticatedRequestUser,
    db: ReturnType<PrismaService["forTenant"]>,
    row: Class & { instructorId: string; storeId: string }
  ): Promise<void> {
    if (actor.role === "INSTRUCTOR" && row.instructorId !== actor.userId) {
      throw new ForbiddenException();
    }
    if (actor.role === "CO_ADMIN") {
      const stores = await this.getAssignedStoreIds(db, actor.userId);
      if (!stores.includes(row.storeId)) {
        throw new ForbiddenException();
      }
    }
  }

  private async assertStoreInTenant(
    db: ReturnType<PrismaService["forTenant"]>,
    storeId: string
  ): Promise<void> {
    const store = await db.store.findFirst({
      where: { id: storeId },
      select: { id: true },
    });
    if (store == null) {
      throw new BadRequestException("Store not found in this merchant");
    }
  }

  private async assertInstructorAssignedToStore(
    db: ReturnType<PrismaService["forTenant"]>,
    instructorId: string,
    storeId: string
  ): Promise<void> {
    const user = await db.user.findFirst({
      where: { id: instructorId, role: UserRole.INSTRUCTOR },
      select: { id: true },
    });
    if (user == null) {
      throw new BadRequestException(
        "Instructor not found or user is not an INSTRUCTOR"
      );
    }

    const link = await db.userStore.findFirst({
      where: { userId: instructorId, storeId },
      select: { storeId: true },
    });
    if (link == null) {
      throw new BadRequestException(
        "Instructor is not assigned to this store"
      );
    }
  }

  private async assertNoInstructorScheduleOverlap(
    db: ReturnType<PrismaService["forTenant"]>,
    instructorId: string,
    dayOfWeek: number,
    startM: number,
    endM: number,
    validFrom: Date,
    validUntil: Date | null
  ): Promise<void> {
    const candidates = await db.classSchedule.findMany({
      where: {
        dayOfWeek,
        class: { instructorId },
      },
      select: {
        startTime: true,
        endTime: true,
        validFrom: true,
        validUntil: true,
      },
    });

    for (const c of candidates) {
      if (
        !validityRangesOverlap(
          validFrom,
          validUntil,
          c.validFrom,
          c.validUntil
        )
      ) {
        continue;
      }
      const cStart = timeToMinutes(c.startTime);
      const cEnd = timeToMinutes(c.endTime);
      if (timeIntervalsOverlapMinutes(startM, endM, cStart, cEnd)) {
        throw new BadRequestException(
          "Schedule overlaps with another slot for this instructor on the same day"
        );
      }
    }
  }

  private mapClassBase(row: Class): IClass {
    return {
      id: row.id,
      merchantId: row.merchantId,
      storeId: row.storeId,
      instructorId: row.instructorId,
      name: row.name,
      description: row.description,
      capacity: row.capacity,
      durationMinutes: row.durationMinutes,
      isActive: row.isActive,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private mapClassListItem(row: ClassListRow): IClassListItem {
    return {
      ...this.mapClassBase(row),
      instructorName: row.instructor.name,
      storeName: row.store.name,
    };
  }

  private mapClassDetail(
    row: Class & { schedules: ClassSchedule[] }
  ): IClassDetail {
    return {
      ...this.mapClassBase(row),
      schedules: row.schedules.map((s) => this.mapSchedule(s)),
    };
  }

  private mapSchedule(row: ClassSchedule): IClassScheduleApi {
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
}
