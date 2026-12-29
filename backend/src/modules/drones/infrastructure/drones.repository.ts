import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class DronesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMissions(farmFilter: any, zoneId?: string) {
    return this.prisma.droneMission.findMany({
      where: {
        ...farmFilter,
        ...(zoneId ? { zoneId } : {}),
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        operator: { select: { id: true, fullName: true } },
        _count: { select: { images: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  findById(id: string) {
    return this.prisma.droneMission.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        operator: { select: { id: true, fullName: true } },
        images: { orderBy: { capturedAt: 'desc' } },
      },
    });
  }
}
