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
        farm: { select: { id: true, name: true } },
        _count: { select: { trees: true, inspections: true, cases: true } },
      },
      orderBy: [{ farm: { name: 'asc' } }, { code: 'asc' }],
    });
  }

  findById(id: string) {
    return this.prisma.agriculturalZone.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true } },
        trees: { orderBy: { treeCode: 'asc' } },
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
