import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class InspectionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(params: {
    farmIds: string[] | null;
    farmId?: string;
    zoneId?: string;
    treeId?: string;
    search?: string;
  }) {
    return this.prisma.inspection.findMany({
      where: {
        ...(params.farmId
          ? { farmId: params.farmId }
          : params.farmIds !== null
          ? { farmId: { in: params.farmIds } }
          : {}),
        ...(params.zoneId ? { zoneId: params.zoneId } : {}),
        ...(params.treeId ? { treeId: params.treeId } : {}),
        ...(params.search
          ? {
              OR: [
                { observationText: { contains: params.search, mode: 'insensitive' } },
                { tree: { treeCode: { contains: params.search, mode: 'insensitive' } } },
                { zone: { code: { contains: params.search, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        tree: { select: { id: true, treeCode: true, qrCode: true, healthStatus: true } },
        inspector: { select: { id: true, fullName: true, email: true } },
        images: { orderBy: { capturedAt: 'desc' } },
        _count: { select: { cases: true } },
      },
      orderBy: { capturedAt: 'desc' },
    });
  }

  findById(id: string) {
    return this.prisma.inspection.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        tree: { select: { id: true, treeCode: true, qrCode: true, healthStatus: true } },
        inspector: { select: { id: true, fullName: true, email: true } },
        images: { orderBy: { capturedAt: 'desc' } },
        cases: { select: { id: true, caseCode: true, title: true, followUpStatus: true } },
      },
    });
  }

  findZone(zoneId: string) {
    return this.prisma.agriculturalZone.findUnique({ where: { id: zoneId } });
  }

  findTree(treeId: string) {
    return this.prisma.tree.findUnique({ where: { id: treeId } });
  }

  create(data: Prisma.InspectionUncheckedCreateInput) {
    return this.prisma.inspection.create({
      data,
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        tree: { select: { id: true, treeCode: true, qrCode: true, healthStatus: true } },
        inspector: { select: { id: true, fullName: true, email: true } },
      },
    });
  }

  update(id: string, data: Prisma.InspectionUpdateInput) {
    return this.prisma.inspection.update({
      where: { id },
      data,
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        tree: { select: { id: true, treeCode: true, qrCode: true, healthStatus: true } },
        inspector: { select: { id: true, fullName: true, email: true } },
      },
    });
  }

  delete(id: string) {
    return this.prisma.inspection.delete({ where: { id } });
  }
}
