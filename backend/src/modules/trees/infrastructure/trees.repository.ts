import { Injectable } from '@nestjs/common';
import { HealthStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class TreesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(params: {
    farmIds: string[] | null;
    farmId?: string;
    zoneId?: string;
    healthStatus?: HealthStatus;
    search?: string;
  }) {
    return this.prisma.tree.findMany({
      where: {
        ...(params.farmId
          ? { farmId: params.farmId }
          : params.farmIds !== null
          ? { farmId: { in: params.farmIds } }
          : {}),
        ...(params.zoneId ? { zoneId: params.zoneId } : {}),
        ...(params.healthStatus ? { healthStatus: params.healthStatus } : {}),
        ...(params.search
          ? {
              OR: [
                { treeCode: { contains: params.search, mode: 'insensitive' } },
                { qrCode: { contains: params.search, mode: 'insensitive' } },
                { variety: { contains: params.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        _count: { select: { inspections: true, cases: true, operations: true } },
      },
      orderBy: [{ farm: { name: 'asc' } }, { treeCode: 'asc' }],
    });
  }

  findById(id: string) {
    return this.prisma.tree.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        inspections: {
          include: { inspector: { select: { id: true, fullName: true } } },
          orderBy: { capturedAt: 'desc' },
          take: 20,
        },
        cases: {
          include: {
            tasks: true,
            followUps: true,
          },
          orderBy: { openedAt: 'desc' },
          take: 20,
        },
        operations: {
          include: { executor: { select: { id: true, fullName: true } } },
          orderBy: { executedAt: 'desc' },
          take: 20,
        },
      },
    });
  }

  findZoneById(zoneId: string) {
    return this.prisma.agriculturalZone.findUnique({ where: { id: zoneId } });
  }

  create(data: Prisma.TreeUncheckedCreateInput) {
    return this.prisma.tree.create({
      data,
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
      },
    });
  }

  update(id: string, data: Prisma.TreeUpdateInput) {
    return this.prisma.tree.update({
      where: { id },
      data,
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
      },
    });
  }

  delete(id: string) {
    return this.prisma.tree.delete({ where: { id } });
  }
}
