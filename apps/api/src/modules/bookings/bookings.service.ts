import type {
  IBookingApi,
  IBookingDetailView,
  IBookingListItem,
  IBookingMyItem,
  IPaginationMeta,
  UserRole as ApiUserRole,
} from "@gym-platform/types";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Booking } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { BookingStatus } from "@prisma/client";

import type {
  IAuthenticatedRequestUser,
  ITenantContext,
} from "../../common/interfaces/authenticated-request.interface";
import { PrismaService } from "../../common/prisma/prisma.service";
import type { CreateBookingDto } from "./dto/create-booking.dto";
import type { ListBookingsQueryDto } from "./dto/list-bookings-query.dto";
import type { PatchBookingStatusDto } from "./dto/patch-booking-status.dto";
import {
  dateOnlyInValidityRange,
  prismaDateToYmd,
  utcWeekdayFromYmd,
  ymdToPrismaDate,
} from "./utils/booking-dates";
import { zonedWallTimeToUtc } from "./utils/zoned-wall-time";

type ITenantDb = ReturnType<PrismaService["forTenant"]>;

export interface IListBookingsResult {
  data: IBookingListItem[];
  meta: IPaginationMeta;
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    dto: CreateBookingDto,
    actor: IAuthenticatedRequestUser
  ): Promise<IBookingApi> {
    if (actor.role !== "CLIENT") {
      throw new ForbiddenException();
    }
    if (actor.merchantId == null) {
      throw new ConflictException("Missing merchant context for booking");
    }

    const merchantId = actor.merchantId;
    const db = this.prisma.forTenant(merchantId);

    const schedule = await db.classSchedule.findFirst({
      where: { id: dto.classScheduleId },
      include: {
        class: true,
        store: { select: { timezone: true } },
      },
    });

    if (schedule == null) {
      throw new ConflictException("Class schedule is not available");
    }

    if (!schedule.class.isActive) {
      throw new ConflictException("This class is not active");
    }

    if (
      !dateOnlyInValidityRange(
        dto.date.trim(),
        schedule.validFrom,
        schedule.validUntil
      )
    ) {
      throw new ConflictException("Date is outside the schedule validity range");
    }

    if (utcWeekdayFromYmd(dto.date) !== schedule.dayOfWeek) {
      throw new ConflictException("Date does not match the schedule weekday");
    }

    const bookingDate = ymdToPrismaDate(dto.date);

    const existing = await db.booking.findFirst({
      where: {
        classScheduleId: schedule.id,
        clientId: actor.userId,
        date: bookingDate,
      },
      select: { id: true },
    });
    if (existing != null) {
      throw new ConflictException("You already have a booking for this slot");
    }

    const confirmedCount = await db.booking.count({
      where: {
        classScheduleId: schedule.id,
        date: bookingDate,
        status: BookingStatus.CONFIRMED,
      },
    });

    if (confirmedCount >= schedule.class.capacity) {
      throw new ConflictException("This class session is full");
    }

    const row = await db.booking.create({
      data: {
        merchantId,
        storeId: schedule.storeId,
        classScheduleId: schedule.id,
        clientId: actor.userId,
        date: bookingDate,
        status: BookingStatus.CONFIRMED,
      },
    });

    return this.mapBooking(row);
  }

  async findAllPaginated(
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined,
    query: ListBookingsQueryDto
  ): Promise<IListBookingsResult> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const coAdminStoreIds =
      actor.role === "CO_ADMIN"
        ? await this.getAssignedStoreIds(db, actor.userId)
        : null;

    const where = this.buildListWhere(actor, query, coAdminStoreIds);

    const safePage = Math.max(1, query.page ?? 1);
    const safeLimit = Math.min(100, Math.max(1, query.limit ?? 20));
    const skip = (safePage - 1) * safeLimit;

    const [total, rows] = await db.$transaction([
      db.booking.count({ where }),
      db.booking.findMany({
        where,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        skip,
        take: safeLimit,
        include: {
          classSchedule: {
            select: {
              class: { select: { id: true, name: true } },
            },
          },
        },
      }),
    ]);

    const totalPages =
      total === 0 ? 0 : Math.max(1, Math.ceil(total / safeLimit));

    return {
      data: rows.map((r) => this.mapBookingListItem(r)),
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages,
      },
    };
  }

  async findOneById(
    id: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IBookingDetailView> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const row = await db.booking.findFirst({
      where: { id },
      include: {
        classSchedule: {
          include: {
            class: { select: { id: true, name: true, instructorId: true } },
            store: { select: { id: true, name: true } },
          },
        },
        client: { select: { id: true, name: true, email: true } },
      },
    });

    if (row == null) {
      throw new NotFoundException("Booking not found");
    }

    if (actor.role === "CLIENT") {
      if (row.clientId !== actor.userId) {
        throw new ForbiddenException();
      }
    } else if (actor.role === "CO_ADMIN") {
      const stores = await this.getAssignedStoreIds(db, actor.userId);
      if (!stores.includes(row.storeId)) {
        throw new ForbiddenException();
      }
    } else if (actor.role === "INSTRUCTOR") {
      if (row.classSchedule.class.instructorId !== actor.userId) {
        throw new ForbiddenException();
      }
    } else if (
      actor.role !== "MERCHANT_ADMIN" &&
      actor.role !== "SUPER_ADMIN"
    ) {
      throw new ForbiddenException();
    }

    return {
      booking: this.mapBooking(row),
      class: {
        id: row.classSchedule.class.id,
        name: row.classSchedule.class.name,
      },
      store: {
        id: row.classSchedule.store.id,
        name: row.classSchedule.store.name,
      },
      client: {
        id: row.client.id,
        name: row.client.name,
        email: row.client.email,
      },
      schedule: {
        id: row.classSchedule.id,
        dayOfWeek: row.classSchedule.dayOfWeek,
        startTime: row.classSchedule.startTime,
        endTime: row.classSchedule.endTime,
      },
    };
  }

  async findMy(actor: IAuthenticatedRequestUser): Promise<IBookingMyItem[]> {
    if (actor.role !== "CLIENT") {
      throw new ForbiddenException();
    }
    if (actor.merchantId == null) {
      throw new BadRequestException("Missing merchant context");
    }

    const db = this.prisma.forTenant(actor.merchantId);

    const rows = await db.booking.findMany({
      where: { clientId: actor.userId },
      orderBy: { date: "desc" },
      include: {
        classSchedule: {
          include: {
            class: {
              select: { id: true, name: true, durationMinutes: true },
            },
            store: { select: { id: true, name: true } },
          },
        },
      },
    });

    return rows.map((r) => ({
      ...this.mapBooking(r),
      class: r.classSchedule.class,
      store: r.classSchedule.store,
    }));
  }

  async cancel(
    id: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IBookingApi> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const row = await db.booking.findFirst({
      where: { id },
      include: {
        classSchedule: {
          include: {
            store: { select: { timezone: true } },
          },
        },
      },
    });

    if (row == null) {
      throw new NotFoundException("Booking not found");
    }

    if (actor.role === "CLIENT") {
      if (row.clientId !== actor.userId) {
        throw new ForbiddenException();
      }
    } else if (actor.role === "CO_ADMIN") {
      const stores = await this.getAssignedStoreIds(db, actor.userId);
      if (!stores.includes(row.storeId)) {
        throw new ForbiddenException();
      }
    } else if (
      actor.role !== "MERCHANT_ADMIN" &&
      actor.role !== "SUPER_ADMIN"
    ) {
      throw new ForbiddenException();
    }

    const ymd = prismaDateToYmd(row.date);
    const startUtc = zonedWallTimeToUtc(
      ymd,
      row.classSchedule.startTime,
      row.classSchedule.store.timezone
    );
    if (new Date().getTime() >= startUtc.getTime()) {
      throw new ConflictException("The class has already started");
    }

    if (row.status !== BookingStatus.CONFIRMED) {
      throw new ConflictException("Only confirmed bookings can be cancelled");
    }

    const updated = await db.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
    });

    return this.mapBooking(updated);
  }

  async patchStatus(
    id: string,
    dto: PatchBookingStatusDto,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IBookingApi> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const row = await db.booking.findFirst({
      where: { id },
      include: {
        classSchedule: {
          include: { class: { select: { instructorId: true } } },
        },
      },
    });

    if (row == null) {
      throw new NotFoundException("Booking not found");
    }

    if (actor.role === "INSTRUCTOR") {
      if (row.classSchedule.class.instructorId !== actor.userId) {
        throw new ForbiddenException();
      }
    } else if (actor.role === "CO_ADMIN") {
      const stores = await this.getAssignedStoreIds(db, actor.userId);
      if (!stores.includes(row.storeId)) {
        throw new ForbiddenException();
      }
    } else if (
      actor.role !== "MERCHANT_ADMIN" &&
      actor.role !== "SUPER_ADMIN"
    ) {
      throw new ForbiddenException();
    }

    if (row.status !== BookingStatus.CONFIRMED) {
      throw new ConflictException("Status can only be updated from CONFIRMED");
    }

    const updated = await db.booking.update({
      where: { id },
      data: { status: dto.status },
    });

    return this.mapBooking(updated);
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
    db: ITenantDb,
    userId: string
  ): Promise<string[]> {
    const rows = await db.userStore.findMany({
      where: { userId },
      select: { storeId: true },
    });
    return rows.map((r) => r.storeId);
  }

  private buildListWhere(
    actor: IAuthenticatedRequestUser,
    query: ListBookingsQueryDto,
    coAdminStoreIds: string[] | null
  ): Prisma.BookingWhereInput {
    const where: Prisma.BookingWhereInput = {};

    if (actor.role === "CLIENT") {
      where.clientId = actor.userId;
      if (query.clientId != null && query.clientId !== actor.userId) {
        throw new ForbiddenException();
      }
    } else if (query.clientId != null) {
      where.clientId = query.clientId;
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

    if (query.date != null) {
      where.date = ymdToPrismaDate(query.date);
    }

    if (query.status != null) {
      where.status = query.status;
    }

    const scheduleFilter: Prisma.ClassScheduleWhereInput = {};
    if (query.classId != null) {
      scheduleFilter.classId = query.classId;
    }
    if (actor.role === "INSTRUCTOR") {
      scheduleFilter.class = { instructorId: actor.userId };
    }
    if (Object.keys(scheduleFilter).length > 0) {
      where.classSchedule = scheduleFilter;
    }

    return where;
  }

  private mapBooking(row: Booking): IBookingApi {
    return {
      id: row.id,
      merchantId: row.merchantId,
      storeId: row.storeId,
      classScheduleId: row.classScheduleId,
      clientId: row.clientId,
      date: prismaDateToYmd(row.date),
      status: row.status as IBookingApi["status"],
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private mapBookingListItem(
    row: Booking & {
      classSchedule: { class: { id: string; name: string } };
    }
  ): IBookingListItem {
    return {
      ...this.mapBooking(row),
      class: row.classSchedule.class,
    };
  }
}
