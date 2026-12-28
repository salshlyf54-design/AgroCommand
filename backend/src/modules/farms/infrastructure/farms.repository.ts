import { Injectable } from '@nestjs/common';
import { FarmRole, MembershipStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class FarmsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(farmIds: string[] | null, search?: string) {
    return this.prisma.farm.findMany({
      where: {
        ...(farmIds !== null ? { id: { in: farmIds } } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { location: { contains: search, mode: 'insensitive' } },
                { owner: { fullName: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        owner: { select: { id: true, fullName: true, email: true } },
        _count: {
          select: {
            zones: true,
            trees: true,
            inspections: true,
            cases: true,
          },
        },
        cases: {
          where: { followUpStatus: { not: 'CLOSED' } },
          select: { id: true },
        },
        inspections: {
          where: { treeId: { not: null } },
          select: { treeId: true },
          distinct: ['treeId'],
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(id: string) {
    return this.prisma.farm.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, fullName: true, email: true } },
        zones: {
          include: { _count: { select: { trees: true, cases: true } } },
          orderBy: { code: 'asc' },
        },
        memberships: {
          where: { status: MembershipStatus.ACTIVE },
          include: { user: { select: { id: true, fullName: true, email: true } } },
        },
        _count: { select: { zones: true, trees: true, inspections: true, cases: true } },
      },
    });
  }

  async createWithOwnerMembership(data: {
    name: string;
    location: string;
    areaHectares?: number;
    irrigationSystem?: string;
    notes?: string;
    ownerId: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const farm = await tx.farm.create({
        data,
        include: {
          owner: { select: { id: true, fullName: true, email: true } },
          _count: { select: { zones: true, trees: true, inspections: true, cases: true } },
        },
      });
      await tx.farmMembership.upsert({
        where: { userId_farmId: { userId: data.ownerId, farmId: farm.id } },
        update: { role: FarmRole.OWNER, status: MembershipStatus.ACTIVE },
        create: {
          userId: data.ownerId,
          farmId: farm.id,
          role: FarmRole.OWNER,
          status: MembershipStatus.ACTIVE,
        },
      });
      return farm;
    });
  }

  update(id: string, data: Prisma.FarmUpdateInput) {
    return this.prisma.farm.update({
      where: { id },
      data,
      include: {
        owner: { select: { id: true, fullName: true, email: true } },
        _count: { select: { zones: true, trees: true, inspections: true, cases: true } },
      },
    });
  }

  delete(id: string) {
    return this.prisma.farm.delete({ where: { id } });
  }
}
