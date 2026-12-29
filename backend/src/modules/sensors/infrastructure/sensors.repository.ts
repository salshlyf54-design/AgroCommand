import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class SensorsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findDevices(farmFilter: any, zoneId?: string) {
    return this.prisma.sensorDevice.findMany({
      where: {
        ...farmFilter,
        ...(zoneId ? { zoneId } : {}),
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        readings: {
          orderBy: { measuredAt: 'desc' },
          take: 1,
        },
        _count: { select: { readings: true } },
      },
      orderBy: [{ zone: { code: 'asc' } }, { deviceCode: 'asc' }],
    });
  }

  findDeviceById(id: string) {
    return this.prisma.sensorDevice.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
      },
    });
  }

  findReadings(farmFilter: any, zoneId?: string, take = 40) {
    return this.prisma.sensorReading.findMany({
      where: {
        ...farmFilter,
        ...(zoneId ? { zoneId } : {}),
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        device: { select: { id: true, deviceCode: true, name: true, depthCm: true } },
      },
      orderBy: { measuredAt: 'desc' },
      take,
    });
  }

  findWeather(farmFilter: any, take = 12) {
    return this.prisma.weatherRecord.findMany({
      where: farmFilter,
      include: { farm: { select: { id: true, name: true } } },
      orderBy: { observedAt: 'desc' },
      take,
    });
  }

  findZonesWithLatestReading(farmFilter: any) {
    return this.prisma.agriculturalZone.findMany({
      where: farmFilter,
      include: {
        farm: { select: { id: true, name: true } },
        sensorReadings: {
          orderBy: { measuredAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { code: 'asc' },
    });
  }
}
