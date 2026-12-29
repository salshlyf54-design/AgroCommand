import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class ZonesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(farmIds: string[] | null, farmId?: string, search?: string) {
    return this.prisma.agriculturalZone.findMany({
      where: {
        ...(farmId ? { farmId } : farmIds !== null ? { farmId: { in: farmIds } } : {}),
        ...(search
          ? {
              OR: [
                { code: { contains: search, mode: 'insensitive' } },
                { name: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        farm: { select: { id: true, name: true, location: true } },
        _count: { select: { trees: true, inspections: true, cases: true } },
      },
      orderBy: [{ farm: { name: 'asc' } }, { code: 'asc' }],
    });
  }

  findById(id: string) {
    return this.prisma.agriculturalZone.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true, location: true, irrigationSystem: true } },
        trees: {
          include: {
            _count: { select: { inspections: true, cases: true } },
          },
          orderBy: { treeCode: 'asc' },
        },
        inspections: {
          include: {
            tree: { select: { id: true, treeCode: true, healthStatus: true } },
            inspector: { select: { id: true, fullName: true } },
          },
          orderBy: { capturedAt: 'desc' },
          take: 20,
        },
        cases: {
          include: {
            tree: { select: { id: true, treeCode: true, healthStatus: true } },
            inspection: { select: { id: true, observationText: true, symptoms: true, capturedAt: true } },
            recommendations: { orderBy: { createdAt: 'desc' } },
            tasks: {
              include: { assignee: { select: { id: true, fullName: true } } },
              orderBy: { dueDate: 'asc' },
            },
            followUps: {
              include: { reviewer: { select: { id: true, fullName: true } } },
              orderBy: { reviewedAt: 'desc' },
            },
          },
          orderBy: { openedAt: 'desc' },
        },
        operations: {
          include: { executor: { select: { id: true, fullName: true } } },
          orderBy: { executedAt: 'desc' },
          take: 10,
        },
        sensorDevices: {
          orderBy: { deviceCode: 'asc' },
        },
        sensorReadings: {
          orderBy: { measuredAt: 'desc' },
          take: 10,
        },
        droneMissions: {
          include: { operator: { select: { id: true, fullName: true } } },
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        _count: { select: { trees: true, inspections: true, cases: true } },
      },
    });
  }

  create(data: Prisma.AgriculturalZoneUncheckedCreateInput) {
    return this.prisma.agriculturalZone.create({
      data,
      include: {
        farm: { select: { id: true, name: true } },
        _count: { select: { trees: true, inspections: true, cases: true } },
      },
    });
  }

  update(id: string, data: Prisma.AgriculturalZoneUpdateInput) {
    return this.prisma.agriculturalZone.update({
      where: { id },
      data,
      include: {
        farm: { select: { id: true, name: true } },
        _count: { select: { trees: true, inspections: true, cases: true } },
      },
    });
  }

  delete(id: string) {
    return this.prisma.agriculturalZone.delete({ where: { id } });
  }
}
