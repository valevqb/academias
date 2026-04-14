import { ConflictException, ForbiddenException } from "@nestjs/common";
import { BookingStatus } from "@prisma/client";

import type { IAuthenticatedRequestUser } from "../../src/common/interfaces/authenticated-request.interface";
import { PrismaService } from "../../src/common/prisma/prisma.service";
import { BookingsService } from "../../src/modules/bookings/bookings.service";
import type { CreateBookingDto } from "../../src/modules/bookings/dto/create-booking.dto";

const MERCHANT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SCHEDULE_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const STORE_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

/** 2025-04-12 es sábado (UTC), alineado con ClassSchedule.dayOfWeek. */
const VALID_YMD = "2025-04-12";

function baseSchedule(overrides?: {
  dayOfWeek?: number;
  capacity?: number;
  isActive?: boolean;
}) {
  return {
    id: SCHEDULE_ID,
    storeId: STORE_ID,
    dayOfWeek: overrides?.dayOfWeek ?? 6,
    validFrom: new Date(Date.UTC(2025, 0, 1)),
    validUntil: new Date(Date.UTC(2026, 11, 31)),
    class: {
      isActive: overrides?.isActive ?? true,
      capacity: overrides?.capacity ?? 10,
    },
    store: { timezone: "UTC" },
  };
}

describe("BookingsService", () => {
  let service: BookingsService;
  let mockDb: {
    classSchedule: { findFirst: jest.Mock };
    booking: {
      findFirst: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      findMany: jest.Mock;
      update: jest.Mock;
    };
    $transaction: jest.Mock;
    userStore: { findMany: jest.Mock };
  };
  let forTenant: jest.Mock;

  const clientActor: IAuthenticatedRequestUser = {
    userId: "user-client",
    merchantId: MERCHANT_ID,
    storeIds: [],
    role: "CLIENT",
  };

  beforeEach(() => {
    mockDb = {
      classSchedule: { findFirst: jest.fn() },
      booking: {
        findFirst: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn(async (arg: unknown) => {
        if (typeof arg === "function") {
          return arg(mockDb);
        }
        return Promise.all((arg as Promise<unknown>[]).map((p) => p));
      }),
      userStore: { findMany: jest.fn() },
    };
    forTenant = jest.fn(() => mockDb);
    const prisma = { forTenant } as unknown as PrismaService;
    service = new BookingsService(prisma);
  });

  describe("create", () => {
    const dto: CreateBookingDto = {
      classScheduleId: SCHEDULE_ID,
      date: VALID_YMD,
    };

    it("should throw ForbiddenException when actor is not CLIENT", async () => {
      const admin: IAuthenticatedRequestUser = {
        ...clientActor,
        role: "MERCHANT_ADMIN",
      };
      await expect(service.create(dto, admin)).rejects.toThrow(ForbiddenException);
    });

    it("should throw ConflictException when class session is full", async () => {
      mockDb.classSchedule.findFirst.mockResolvedValue(baseSchedule());
      mockDb.booking.findFirst.mockResolvedValue(null);
      mockDb.booking.count.mockResolvedValue(10);

      await expect(service.create(dto, clientActor)).rejects.toThrow(ConflictException);
      await expect(service.create(dto, clientActor)).rejects.toThrow(
        "This class session is full",
      );
    });

    it("should throw ConflictException when duplicate booking exists", async () => {
      mockDb.classSchedule.findFirst.mockResolvedValue(baseSchedule());
      mockDb.booking.findFirst.mockResolvedValue({ id: "existing" });

      await expect(service.create(dto, clientActor)).rejects.toThrow(ConflictException);
      await expect(service.create(dto, clientActor)).rejects.toThrow(
        "You already have a booking for this slot",
      );
    });

    it("should throw ConflictException when date does not match schedule weekday", async () => {
      mockDb.classSchedule.findFirst.mockResolvedValue(
        baseSchedule({ dayOfWeek: 1 }),
      );

      await expect(service.create(dto, clientActor)).rejects.toThrow(ConflictException);
      await expect(service.create(dto, clientActor)).rejects.toThrow(
        "Date does not match the schedule weekday",
      );
    });

    it("should create booking when capacity allows and slot is free", async () => {
      mockDb.classSchedule.findFirst.mockResolvedValue(baseSchedule());
      mockDb.booking.findFirst.mockResolvedValue(null);
      mockDb.booking.count.mockResolvedValue(3);
      const createdAt = new Date();
      mockDb.booking.create.mockResolvedValue({
        id: "book-new",
        merchantId: MERCHANT_ID,
        storeId: STORE_ID,
        classScheduleId: SCHEDULE_ID,
        clientId: clientActor.userId,
        date: new Date(Date.UTC(2025, 3, 12)),
        status: BookingStatus.CONFIRMED,
        createdAt,
        updatedAt: createdAt,
      });

      const result = await service.create(dto, clientActor);

      expect(result.id).toBe("book-new");
      expect(mockDb.booking.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            merchantId: MERCHANT_ID,
            clientId: clientActor.userId,
            status: BookingStatus.CONFIRMED,
          }),
        }),
      );
    });
  });

  describe("cancel", () => {
    const ctx = {
      merchantId: MERCHANT_ID,
      storeIds: [] as string[],
      role: "CLIENT" as const,
    };

    it("should throw ConflictException when class has already started", async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date("2025-04-12T12:00:00.000Z"));

      mockDb.booking.findFirst.mockResolvedValue({
        id: "b1",
        clientId: clientActor.userId,
        storeId: STORE_ID,
        status: BookingStatus.CONFIRMED,
        date: new Date(Date.UTC(2025, 3, 12)),
        classSchedule: {
          startTime: "09:00",
          store: { timezone: "UTC" },
        },
      });

      await expect(
        service.cancel("b1", clientActor, ctx),
      ).rejects.toThrow(ConflictException);
      await expect(
        service.cancel("b1", clientActor, ctx),
      ).rejects.toThrow("The class has already started");

      jest.useRealTimers();
    });

    it("should cancel confirmed booking before start time", async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date("2025-04-12T08:00:00.000Z"));

      mockDb.booking.findFirst.mockResolvedValue({
        id: "b1",
        clientId: clientActor.userId,
        storeId: STORE_ID,
        status: BookingStatus.CONFIRMED,
        date: new Date(Date.UTC(2025, 3, 12)),
        classSchedule: {
          startTime: "09:00",
          store: { timezone: "UTC" },
        },
      });
      const updatedAt = new Date();
      mockDb.booking.update.mockResolvedValue({
        id: "b1",
        merchantId: MERCHANT_ID,
        storeId: STORE_ID,
        classScheduleId: SCHEDULE_ID,
        clientId: clientActor.userId,
        date: new Date(Date.UTC(2025, 3, 12)),
        status: BookingStatus.CANCELLED,
        createdAt: updatedAt,
        updatedAt,
      });

      const result = await service.cancel("b1", clientActor, ctx);

      expect(result.status).toBe("CANCELLED");
      expect(mockDb.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: BookingStatus.CANCELLED },
        }),
      );

      jest.useRealTimers();
    });
  });
});
