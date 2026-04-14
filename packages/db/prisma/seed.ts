import {
  BookingStatus,
  MerchantStatus,
  PrismaClient,
  UserRole,
} from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash("Password123!", 12);

  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.deleteMany();
    await tx.booking.deleteMany();
    await tx.classSchedule.deleteMany();
    await tx.class.deleteMany();
    await tx.userStore.deleteMany();
    await tx.user.deleteMany();
    await tx.store.deleteMany();
    await tx.merchant.deleteMany();
  });

  await prisma.user.create({
    data: {
      email: "super.admin@gym-platform.dev",
      passwordHash,
      name: "Super Admin",
      role: UserRole.SUPER_ADMIN,
      merchantId: null,
      avatarUrl: "",
    },
  });

  const merchant = await prisma.merchant.create({
    data: {
      name: "FitDance Academy",
      slug: "fitdance-academy",
      status: MerchantStatus.ACTIVE,
      plan: "pro",
      settings: {
        brandName: "FitDance Academy",
        theme: "dark",
      },
    },
  });

  const storeCentro = await prisma.store.create({
    data: {
      merchantId: merchant.id,
      name: "Sede Centro",
      slug: "centro",
      address: "Av. Principal 100, Ciudad",
      phone: "+506 2222-1111",
      email: "centro@fitdance.example",
      timezone: "America/Costa_Rica",
      landingConfig: {
        heroTitle: "Baila con nosotros en Centro",
        ctaLabel: "Reservar clase",
      },
    },
  });

  const storeNorte = await prisma.store.create({
    data: {
      merchantId: merchant.id,
      name: "Sede Norte",
      slug: "norte",
      address: "Plaza Norte local 5",
      phone: "+506 2222-2222",
      email: "norte@fitdance.example",
      timezone: "America/Costa_Rica",
      landingConfig: {
        heroTitle: "FitDance Norte",
        ctaLabel: "Ver horarios",
      },
    },
  });

  await prisma.user.create({
    data: {
      merchantId: merchant.id,
      email: "admin@fitdance.example",
      passwordHash,
      name: "María Administradora",
      role: UserRole.MERCHANT_ADMIN,
    },
  });

  const coAdmin = await prisma.user.create({
    data: {
      merchantId: merchant.id,
      email: "coadmin@fitdance.example",
      passwordHash,
      name: "Carlos Co-Admin",
      role: UserRole.CO_ADMIN,
    },
  });

  const instructorAna = await prisma.user.create({
    data: {
      merchantId: merchant.id,
      email: "ana.instructor@fitdance.example",
      passwordHash,
      name: "Ana Instructora",
      role: UserRole.INSTRUCTOR,
    },
  });

  const instructorLuis = await prisma.user.create({
    data: {
      merchantId: merchant.id,
      email: "luis.instructor@fitdance.example",
      passwordHash,
      name: "Luis Instructor",
      role: UserRole.INSTRUCTOR,
    },
  });

  const c1 = await prisma.user.create({
    data: {
      merchantId: merchant.id,
      email: "cliente1@example.com",
      passwordHash,
      name: "Cliente Uno",
      role: UserRole.CLIENT,
    },
  });

  const c2 = await prisma.user.create({
    data: {
      merchantId: merchant.id,
      email: "cliente2@example.com",
      passwordHash,
      name: "Cliente Dos",
      role: UserRole.CLIENT,
    },
  });

  const c3 = await prisma.user.create({
    data: {
      merchantId: merchant.id,
      email: "cliente3@example.com",
      passwordHash,
      name: "Cliente Tres",
      role: UserRole.CLIENT,
    },
  });

  await prisma.userStore.createMany({
    data: [
      {
        merchantId: merchant.id,
        userId: coAdmin.id,
        storeId: storeCentro.id,
      },
      {
        merchantId: merchant.id,
        userId: coAdmin.id,
        storeId: storeNorte.id,
      },
      {
        merchantId: merchant.id,
        userId: instructorAna.id,
        storeId: storeCentro.id,
      },
      {
        merchantId: merchant.id,
        userId: instructorAna.id,
        storeId: storeNorte.id,
      },
      {
        merchantId: merchant.id,
        userId: instructorLuis.id,
        storeId: storeNorte.id,
      },
    ],
  });

  const classPole = await prisma.class.create({
    data: {
      merchantId: merchant.id,
      storeId: storeCentro.id,
      instructorId: instructorAna.id,
      name: "Pole Dance Nivel 1",
      description: "Introducción técnica y fuerza.",
      capacity: 8,
      durationMinutes: 60,
    },
  });

  const classYoga = await prisma.class.create({
    data: {
      merchantId: merchant.id,
      storeId: storeCentro.id,
      instructorId: instructorAna.id,
      name: "Yoga Flow",
      description: "Vinyasa suave para todos los niveles.",
      capacity: 15,
      durationMinutes: 55,
    },
  });

  const classHiit = await prisma.class.create({
    data: {
      merchantId: merchant.id,
      storeId: storeCentro.id,
      instructorId: instructorAna.id,
      name: "HIIT Express",
      description: "Cardio de alta intensidad en 45 minutos.",
      capacity: 12,
      durationMinutes: 45,
    },
  });

  const classStretch = await prisma.class.create({
    data: {
      merchantId: merchant.id,
      storeId: storeNorte.id,
      instructorId: instructorLuis.id,
      name: "Stretch & Mobility",
      description: "Movilidad y recuperación activa.",
      capacity: 20,
      durationMinutes: 50,
    },
  });

  const classZumba = await prisma.class.create({
    data: {
      merchantId: merchant.id,
      storeId: storeNorte.id,
      instructorId: instructorLuis.id,
      name: "Zumba Party",
      description: "Ritmos latinos y cardio divertido.",
      capacity: 25,
      durationMinutes: 60,
    },
  });

  const schedPole = await prisma.classSchedule.create({
    data: {
      merchantId: merchant.id,
      storeId: storeCentro.id,
      classId: classPole.id,
      dayOfWeek: 1,
      startTime: "09:00",
      endTime: "10:00",
      validFrom: new Date("2025-01-01T00:00:00.000Z"),
      validUntil: null,
    },
  });

  const schedYoga = await prisma.classSchedule.create({
    data: {
      merchantId: merchant.id,
      storeId: storeCentro.id,
      classId: classYoga.id,
      dayOfWeek: 2,
      startTime: "18:00",
      endTime: "18:55",
      validFrom: new Date("2025-01-01T00:00:00.000Z"),
      validUntil: null,
    },
  });

  const schedHiit = await prisma.classSchedule.create({
    data: {
      merchantId: merchant.id,
      storeId: storeCentro.id,
      classId: classHiit.id,
      dayOfWeek: 3,
      startTime: "07:00",
      endTime: "07:45",
      validFrom: new Date("2025-01-01T00:00:00.000Z"),
      validUntil: null,
    },
  });

  const schedStretch = await prisma.classSchedule.create({
    data: {
      merchantId: merchant.id,
      storeId: storeNorte.id,
      classId: classStretch.id,
      dayOfWeek: 4,
      startTime: "08:00",
      endTime: "08:50",
      validFrom: new Date("2025-01-01T00:00:00.000Z"),
      validUntil: null,
    },
  });

  const schedZumba = await prisma.classSchedule.create({
    data: {
      merchantId: merchant.id,
      storeId: storeNorte.id,
      classId: classZumba.id,
      dayOfWeek: 5,
      startTime: "17:30",
      endTime: "18:30",
      validFrom: new Date("2025-01-01T00:00:00.000Z"),
      validUntil: null,
    },
  });

  const bookingRows: Array<{
    classScheduleId: string;
    clientId: string;
    date: Date;
    merchantId: string;
    storeId: string;
    status: BookingStatus;
  }> = [
    {
      classScheduleId: schedPole.id,
      clientId: c1.id,
      date: new Date("2026-06-08T00:00:00.000Z"),
      merchantId: merchant.id,
      storeId: storeCentro.id,
      status: BookingStatus.CONFIRMED,
    },
    {
      classScheduleId: schedYoga.id,
      clientId: c1.id,
      date: new Date("2026-06-09T00:00:00.000Z"),
      merchantId: merchant.id,
      storeId: storeCentro.id,
      status: BookingStatus.CONFIRMED,
    },
    {
      classScheduleId: schedYoga.id,
      clientId: c2.id,
      date: new Date("2026-06-09T00:00:00.000Z"),
      merchantId: merchant.id,
      storeId: storeCentro.id,
      status: BookingStatus.CONFIRMED,
    },
    {
      classScheduleId: schedHiit.id,
      clientId: c2.id,
      date: new Date("2026-06-10T00:00:00.000Z"),
      merchantId: merchant.id,
      storeId: storeCentro.id,
      status: BookingStatus.COMPLETED,
    },
    {
      classScheduleId: schedHiit.id,
      clientId: c3.id,
      date: new Date("2026-06-10T00:00:00.000Z"),
      merchantId: merchant.id,
      storeId: storeCentro.id,
      status: BookingStatus.CONFIRMED,
    },
    {
      classScheduleId: schedStretch.id,
      clientId: c3.id,
      date: new Date("2026-06-11T00:00:00.000Z"),
      merchantId: merchant.id,
      storeId: storeNorte.id,
      status: BookingStatus.CONFIRMED,
    },
    {
      classScheduleId: schedZumba.id,
      clientId: c1.id,
      date: new Date("2026-06-12T00:00:00.000Z"),
      merchantId: merchant.id,
      storeId: storeNorte.id,
      status: BookingStatus.NO_SHOW,
    },
    {
      classScheduleId: schedZumba.id,
      clientId: c3.id,
      date: new Date("2026-06-12T00:00:00.000Z"),
      merchantId: merchant.id,
      storeId: storeNorte.id,
      status: BookingStatus.CONFIRMED,
    },
  ];

  await prisma.booking.createMany({ data: bookingRows });
}

void main()
  .catch((error: unknown) => {
    process.stderr.write(`${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
