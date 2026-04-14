import type { IPaginationMeta, IUser, UserRole as ApiUserRole } from "@gym-platform/types";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { UserRole } from "@prisma/client";
import * as bcrypt from "bcrypt";

import { BCRYPT_ROUNDS } from "../../common/constants/bcrypt-rounds";
import type {
  IAuthenticatedRequestUser,
  ITenantContext,
} from "../../common/interfaces/authenticated-request.interface";
import { PrismaService } from "../../common/prisma/prisma.service";
import type { AssignUserStoresDto } from "./dto/assign-user-stores.dto";
import type { CreateUserDto } from "./dto/create-user.dto";
import type { ListUsersQueryDto } from "./dto/list-users-query.dto";
import type { UpdateUserDto } from "./dto/update-user.dto";

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  merchantId: true,
  avatarUrl: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  userStores: { select: { storeId: true } },
} satisfies Prisma.UserSelect;

type IUserRow = Prisma.UserGetPayload<{ select: typeof USER_PUBLIC_SELECT }>;

export interface IListUsersResult {
  data: IUser[];
  meta: IPaginationMeta;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllPaginated(
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined,
    query: ListUsersQueryDto
  ): Promise<IListUsersResult> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const safePage = Math.max(1, query.page ?? 1);
    const safeLimit = Math.min(100, Math.max(1, query.limit ?? 20));
    const skip = (safePage - 1) * safeLimit;

    const trimmed = query.search?.trim();
    const where: Prisma.UserWhereInput = {
      ...(query.role != null ? { role: query.role } : {}),
      ...(query.storeId != null
        ? { userStores: { some: { storeId: query.storeId } } }
        : {}),
      ...(trimmed != null && trimmed.length > 0
        ? {
            OR: [
              { name: { contains: trimmed, mode: "insensitive" } },
              { email: { contains: trimmed, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, rows] = await db.$transaction([
      db.user.count({ where }),
      db.user.findMany({
        where,
        select: USER_PUBLIC_SELECT,
        orderBy: { createdAt: "desc" },
        skip,
        take: safeLimit,
      }),
    ]);

    const totalPages = total === 0 ? 0 : Math.max(1, Math.ceil(total / safeLimit));

    return {
      data: rows.map((row) => this.mapToIUser(row)),
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages,
      },
    };
  }

  async findOne(
    id: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IUser> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const row = await db.user.findFirst({
      where: { id },
      select: USER_PUBLIC_SELECT,
    });
    if (row == null) {
      throw new NotFoundException("User not found");
    }
    return this.mapToIUser(row);
  }

  async create(
    dto: CreateUserDto,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IUser> {
    this.assertCreateRolePolicy(actor, dto.role);

    const targetMerchantId = this.resolveTargetMerchantId(actor, ctx, dto.role);

    if (dto.storeIds != null && dto.storeIds.length > 0) {
      if (targetMerchantId == null) {
        throw new BadRequestException(
          "storeIds are not allowed for users without a merchant"
        );
      }
      await this.assertStoresBelongToMerchant(targetMerchantId, dto.storeIds);
    }

    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing != null) {
      throw new ConflictException("Email already registered");
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const avatarUrl = dto.avatarUrl ?? "";

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          name: dto.name,
          role: dto.role,
          merchantId: targetMerchantId,
          avatarUrl,
        },
        select: { id: true },
      });

      if (
        dto.storeIds != null &&
        dto.storeIds.length > 0 &&
        targetMerchantId != null
      ) {
        await tx.userStore.createMany({
          data: dto.storeIds.map((storeId) => ({
            userId: created.id,
            storeId,
            merchantId: targetMerchantId,
          })),
        });
      }

      return tx.user.findUniqueOrThrow({
        where: { id: created.id },
        select: USER_PUBLIC_SELECT,
      });
    });

    return this.mapToIUser(user);
  }

  async update(
    id: string,
    dto: UpdateUserDto,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IUser> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const existing = await db.user.findFirst({
      where: { id },
      select: USER_PUBLIC_SELECT,
    });
    if (existing == null) {
      throw new NotFoundException("User not found");
    }

    if (dto.role != null) {
      this.assertPrivilegedRoleAssignment(actor, dto.role);
    }

    if (dto.email != null) {
      const email = dto.email.toLowerCase().trim();
      const taken = await this.prisma.user.findFirst({
        where: { email, NOT: { id } },
        select: { id: true },
      });
      if (taken != null) {
        throw new ConflictException("Email already registered");
      }
    }

    const data: Prisma.UserUpdateInput = {};
    if (dto.name != null) {
      data.name = dto.name;
    }
    if (dto.email != null) {
      data.email = dto.email.toLowerCase().trim();
    }
    if (dto.role != null) {
      data.role = dto.role;
    }
    if (dto.avatarUrl !== undefined) {
      data.avatarUrl = dto.avatarUrl;
    }

    const row = await db.user.update({
      where: { id },
      data,
      select: USER_PUBLIC_SELECT,
    });

    return this.mapToIUser(row);
  }

  async softDelete(
    id: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IUser> {
    if (actor.userId === id) {
      throw new BadRequestException("Cannot deactivate your own account");
    }

    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const existing = await db.user.findFirst({
      where: { id },
      select: { id: true },
    });
    if (existing == null) {
      throw new NotFoundException("User not found");
    }

    const row = await db.user.update({
      where: { id },
      data: { isActive: false },
      select: USER_PUBLIC_SELECT,
    });

    return this.mapToIUser(row);
  }

  async assignStores(
    userId: string,
    body: AssignUserStoresDto,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IUser> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const target = await db.user.findFirst({
      where: { id: userId },
      select: { id: true },
    });
    if (target == null) {
      throw new NotFoundException("User not found");
    }

    await this.assertStoresBelongToMerchant(merchantId, body.storeIds);

    await db.userStore.createMany({
      data: body.storeIds.map((storeId) => ({
        userId,
        storeId,
        merchantId,
      })),
      skipDuplicates: true,
    });

    const row = await db.user.findFirstOrThrow({
      where: { id: userId },
      select: USER_PUBLIC_SELECT,
    });

    return this.mapToIUser(row);
  }

  async removeStoreAssignment(
    userId: string,
    storeId: string,
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined
  ): Promise<IUser> {
    const merchantId = this.requireMerchantScope(ctx, actor.role);
    const db = this.prisma.forTenant(merchantId);

    const target = await db.user.findFirst({
      where: { id: userId },
      select: { id: true },
    });
    if (target == null) {
      throw new NotFoundException("User not found");
    }

    const result = await db.userStore.deleteMany({
      where: { userId, storeId },
    });
    if (result.count === 0) {
      throw new NotFoundException("Store assignment not found");
    }

    const row = await db.user.findFirstOrThrow({
      where: { id: userId },
      select: USER_PUBLIC_SELECT,
    });

    return this.mapToIUser(row);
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

  private assertCreateRolePolicy(
    actor: IAuthenticatedRequestUser,
    targetRole: UserRole
  ): void {
    if (actor.role === "MERCHANT_ADMIN") {
      if (
        targetRole === UserRole.SUPER_ADMIN ||
        targetRole === UserRole.MERCHANT_ADMIN
      ) {
        throw new ForbiddenException("Cannot create user with this role");
      }
    }
    if (actor.role !== "MERCHANT_ADMIN" && actor.role !== "SUPER_ADMIN") {
      throw new ForbiddenException();
    }
  }

  private resolveTargetMerchantId(
    actor: IAuthenticatedRequestUser,
    ctx: ITenantContext | undefined,
    targetRole: UserRole
  ): string | null {
    if (targetRole === UserRole.SUPER_ADMIN) {
      return null;
    }
    if (actor.role === "MERCHANT_ADMIN") {
      if (actor.merchantId == null) {
        throw new ForbiddenException("Merchant context required");
      }
      return actor.merchantId;
    }
    if (actor.role === "SUPER_ADMIN") {
      return this.requireMerchantScope(ctx, actor.role);
    }
    throw new ForbiddenException();
  }

  private assertPrivilegedRoleAssignment(
    actor: IAuthenticatedRequestUser,
    newRole: UserRole
  ): void {
    if (
      (newRole === UserRole.SUPER_ADMIN ||
        newRole === UserRole.MERCHANT_ADMIN) &&
      actor.role !== "SUPER_ADMIN"
    ) {
      throw new ForbiddenException(
        "Only a super admin can assign MERCHANT_ADMIN or SUPER_ADMIN roles"
      );
    }
  }

  private async assertStoresBelongToMerchant(
    merchantId: string,
    storeIds: string[]
  ): Promise<void> {
    const count = await this.prisma.store.count({
      where: {
        merchantId,
        id: { in: storeIds },
      },
    });
    if (count !== storeIds.length) {
      throw new BadRequestException(
        "One or more stores do not belong to the merchant"
      );
    }
  }

  private mapToIUser(row: IUserRow): IUser {
    return {
      id: row.id,
      merchantId: row.merchantId,
      email: row.email,
      name: row.name,
      role: row.role as ApiUserRole,
      avatarUrl: row.avatarUrl,
      isActive: row.isActive,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      storeIds: row.userStores.map((us) => us.storeId),
    };
  }
}
