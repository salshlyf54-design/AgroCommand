import { Injectable } from '@nestjs/common';
import { AccountStatus, FarmRole, MembershipStatus, Prisma, SystemRole } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  systemRole: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  memberships: {
    include: {
      farm: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(search?: string, status?: AccountStatus) {
    return this.prisma.user.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { fullName: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: SAFE_USER_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: SAFE_USER_SELECT,
    });
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  create(data: {
    email: string;
    passwordHash: string;
    fullName: string;
    phone?: string;
    systemRole: SystemRole;
  }) {
    return this.prisma.user.create({
      data,
      select: SAFE_USER_SELECT,
    });
  }

  update(id: string, data: Prisma.UserUpdateInput) {
    return this.prisma.user.update({
      where: { id },
      data,
      select: SAFE_USER_SELECT,
    });
  }

  upsertMembership(userId: string, farmId: string, role: FarmRole, status: MembershipStatus) {
    return this.prisma.farmMembership.upsert({
      where: { userId_farmId: { userId, farmId } },
      update: { role, status, endDate: status === MembershipStatus.REVOKED ? new Date() : null },
      create: { userId, farmId, role, status },
      include: { farm: { select: { id: true, name: true } } },
    });
  }

  listFarmAssignees(farmId: string) {
    return this.prisma.user.findMany({
      where: {
        status: AccountStatus.ACTIVE,
        memberships: {
          some: { farmId, status: MembershipStatus.ACTIVE },
        },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        memberships: {
          where: { farmId, status: MembershipStatus.ACTIVE },
          select: { role: true },
        },
      },
    });
  }
}
