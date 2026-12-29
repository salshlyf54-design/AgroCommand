import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AlertStatus,
  FarmRole,
  PriorityLevel,
  ReadingQualityFlag,
  SensorDeviceStatus,
  WeatherRecordType,
} from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import {
  computeZoneIrrigationGuidance,
  evaluateReadingQuality,
} from '../domain/irrigation-guidance.rules';
import { SensorsRepository } from '../infrastructure/sensors.repository';
import {
  CreateSensorDeviceDto,
  CreateSensorReadingDto,
  CreateWeatherRecordDto,
  UpdateSensorDeviceDto,
} from './dto/sensor.dto';

@Injectable()
export class SensorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: SensorsRepository,
    private readonly farmAccess: FarmAccessService,
    private readonly audit: AuditService,
  ) {}

  async getOverview(user: AuthenticatedUser, farmId?: string, zoneId?: string) {
    let farmFilter: any = {};
    if (farmId) {
      await this.farmAccess.assertFarmAccess(user, farmId);
      farmFilter = { farmId };
    } else {
      const authorizedIds = await this.farmAccess.getAuthorizedFarmIds(user);
      if (authorizedIds !== null) {
        farmFilter = { farmId: { in: authorizedIds } };
      }
    }

    const [devices, readings, weatherRecords, zones] = await Promise.all([
      this.repo.findDevices(farmFilter, zoneId),
      this.repo.findReadings(farmFilter, zoneId, 30),
      this.repo.findWeather(farmFilter, 10),
      this.repo.findZonesWithLatestReading(farmFilter),
    ]);

    const currentWeather =
      weatherRecords.find((w) => w.recordType === WeatherRecordType.OBSERVATION) ??
      weatherRecords[0] ??
      null;
    const forecasts = weatherRecords
      .filter((w) => w.recordType === WeatherRecordType.FORECAST)
      .sort((a, b) => a.observedAt.getTime() - b.observedAt.getTime());

    const nextRainMm = forecasts.reduce((max, f) => Math.max(max, Number(f.rainMm ?? 0)), 0);
    const nextRainProbPct = forecasts.reduce((max, f) => Math.max(max, f.rainProbPct ?? 0), 0);

    const irrigationGuidance = zones.map((z) => {
      const latest = z.sensorReadings[0];
      return computeZoneIrrigationGuidance({
        zoneId: z.id,
        zoneCode: z.code,
        zoneName: z.name,
        farmId: z.farmId,
        latestReading: latest
          ? {
              soilMoisturePct: latest.soilMoisturePct !== null ? Number(latest.soilMoisturePct) : null,
              soilPh: latest.soilPh !== null ? Number(latest.soilPh) : null,
              soilTempC: latest.soilTempC !== null ? Number(latest.soilTempC) : null,
              soilEcUsCm: latest.soilEcUsCm !== null ? Number(latest.soilEcUsCm) : null,
              qualityFlag: latest.qualityFlag,
              measuredAt: latest.measuredAt,
            }
          : null,
        expectedRainMm: nextRainMm,
        expectedRainProbPct: nextRainProbPct,
      });
    });

    const validMoistures = irrigationGuidance
      .map((g) => g.soilMoisturePct)
      .filter((v): v is number => v !== null);
    const avgSoilMoisturePct =
      validMoistures.length > 0
        ? Math.round((validMoistures.reduce((a, b) => a + b, 0) / validMoistures.length) * 10) / 10
        : null;

    const validPhs = irrigationGuidance
      .map((g) => g.soilPh)
      .filter((v): v is number => v !== null);
    const avgSoilPh =
      validPhs.length > 0
        ? Math.round((validPhs.reduce((a, b) => a + b, 0) / validPhs.length) * 100) / 100
        : null;

    return {
      summary: {
        totalDevices: devices.length,
        onlineDevices: devices.filter((d) => d.status === SensorDeviceStatus.ONLINE).length,
        avgSoilMoisturePct,
        avgSoilPh,
        zonesNeedingCheck: irrigationGuidance.filter((g) => g.needsVerificationTask).length,
      },
      currentWeather: currentWeather
        ? {
            ...currentWeather,
            tempC: Number(currentWeather.tempC),
            humidityPct: Number(currentWeather.humidityPct),
            windSpeedKmh: currentWeather.windSpeedKmh !== null ? Number(currentWeather.windSpeedKmh) : null,
            rainMm: currentWeather.rainMm !== null ? Number(currentWeather.rainMm) : 0,
          }
        : null,
      forecasts: forecasts.map((f) => ({
        ...f,
        tempC: Number(f.tempC),
        humidityPct: Number(f.humidityPct),
        windSpeedKmh: f.windSpeedKmh !== null ? Number(f.windSpeedKmh) : null,
        rainMm: f.rainMm !== null ? Number(f.rainMm) : 0,
      })),
      devices: devices.map((d) => ({
        ...d,
        latestReading: d.readings[0]
          ? {
              ...d.readings[0],
              soilMoisturePct: d.readings[0].soilMoisturePct !== null ? Number(d.readings[0].soilMoisturePct) : null,
              soilTempC: d.readings[0].soilTempC !== null ? Number(d.readings[0].soilTempC) : null,
              soilPh: d.readings[0].soilPh !== null ? Number(d.readings[0].soilPh) : null,
              soilEcUsCm: d.readings[0].soilEcUsCm !== null ? Number(d.readings[0].soilEcUsCm) : null,
              nitrogenPpm: d.readings[0].nitrogenPpm !== null ? Number(d.readings[0].nitrogenPpm) : null,
              phosphorusPpm: d.readings[0].phosphorusPpm !== null ? Number(d.readings[0].phosphorusPpm) : null,
              potassiumPpm: d.readings[0].potassiumPpm !== null ? Number(d.readings[0].potassiumPpm) : null,
              airTempC: d.readings[0].airTempC !== null ? Number(d.readings[0].airTempC) : null,
              airHumidityPct: d.readings[0].airHumidityPct !== null ? Number(d.readings[0].airHumidityPct) : null,
            }
          : null,
      })),
      readings: readings.map((r) => ({
        ...r,
        soilMoisturePct: r.soilMoisturePct !== null ? Number(r.soilMoisturePct) : null,
        soilTempC: r.soilTempC !== null ? Number(r.soilTempC) : null,
        soilPh: r.soilPh !== null ? Number(r.soilPh) : null,
        soilEcUsCm: r.soilEcUsCm !== null ? Number(r.soilEcUsCm) : null,
        nitrogenPpm: r.nitrogenPpm !== null ? Number(r.nitrogenPpm) : null,
        phosphorusPpm: r.phosphorusPpm !== null ? Number(r.phosphorusPpm) : null,
        potassiumPpm: r.potassiumPpm !== null ? Number(r.potassiumPpm) : null,
      })),
      irrigationGuidance,
    };
  }

  async createDevice(dto: CreateSensorDeviceDto, user: AuthenticatedUser) {
    await this.farmAccess.assertFarmAccess(user, dto.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    const zone = await this.prisma.agriculturalZone.findUnique({ where: { id: dto.zoneId } });
    if (!zone || zone.farmId !== dto.farmId) {
      throw new BadRequestException('القطاع الزراعي المحدد غير مرتبط بهذه المزرعة.');
    }

    const exists = await this.prisma.sensorDevice.findUnique({
      where: { deviceCode: dto.deviceCode.trim().toUpperCase() },
    });
    if (exists) {
      throw new ConflictException('رمز جهاز الحساس مستخدم مسبقًا.');
    }

    const device = await this.prisma.sensorDevice.create({
      data: {
        farmId: dto.farmId,
        zoneId: dto.zoneId,
        deviceCode: dto.deviceCode.trim().toUpperCase(),
        name: dto.name.trim(),
        deviceType: dto.deviceType,
        modelName: dto.modelName?.trim() || 'DFRobot SEN0604 + ESP32',
        protocol: dto.protocol?.trim() || 'RS485/Modbus-ESP32',
        depthCm: dto.depthCm ?? 25,
        batteryPct: dto.batteryPct ?? 100,
        status: SensorDeviceStatus.ONLINE,
        calibrationDate: dto.calibrationDate ? new Date(dto.calibrationDate) : new Date(),
        lastSeenAt: new Date(),
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
      },
    });

    await this.audit.log({
      farmId: dto.farmId,
      actorId: user.id,
      action: 'SENSOR_DEVICE_CREATED',
      resourceType: 'SensorDevice',
      resourceId: device.id,
      details: { deviceCode: device.deviceCode, zoneCode: device.zone.code },
    });

    return device;
  }

  async updateDevice(id: string, dto: UpdateSensorDeviceDto, user: AuthenticatedUser) {
    const existing = await this.repo.findDeviceById(id);
    if (!existing) throw new NotFoundException('جهاز الحساس غير موجود.');

    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    const updated = await this.prisma.sensorDevice.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.batteryPct !== undefined ? { batteryPct: dto.batteryPct } : {}),
        ...(dto.calibrationDate ? { calibrationDate: new Date(dto.calibrationDate) } : {}),
      },
    });

    await this.audit.log({
      farmId: existing.farmId,
      actorId: user.id,
      action: 'SENSOR_DEVICE_UPDATED',
      resourceType: 'SensorDevice',
      resourceId: id,
      details: { status: updated.status },
    });

    return updated;
  }

  async recordReading(dto: CreateSensorReadingDto, user: AuthenticatedUser) {
    const device = await this.repo.findDeviceById(dto.deviceId);
    if (!device) throw new NotFoundException('جهاز الحساس غير موجود.');

    await this.farmAccess.assertFarmAccess(user, device.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    if (device.status === SensorDeviceStatus.DISABLED) {
      throw new BadRequestException('تم تعطيل هذا الحساس ولا يقبل قراءات جديدة.');
    }

    const qualityFlag = evaluateReadingQuality({
      soilMoisturePct: dto.soilMoisturePct,
      soilPh: dto.soilPh,
      soilTempC: dto.soilTempC,
      soilEcUsCm: dto.soilEcUsCm,
      explicitFlag: dto.qualityFlag,
    });

    const reading = await this.prisma.sensorReading.create({
      data: {
        farmId: device.farmId,
        zoneId: device.zoneId,
        deviceId: device.id,
        soilMoisturePct: dto.soilMoisturePct ?? null,
        soilTempC: dto.soilTempC ?? null,
        soilPh: dto.soilPh ?? null,
        soilEcUsCm: dto.soilEcUsCm ?? null,
        nitrogenPpm: dto.nitrogenPpm ?? null,
        phosphorusPpm: dto.phosphorusPpm ?? null,
        potassiumPpm: dto.potassiumPpm ?? null,
        airTempC: dto.airTempC ?? null,
        airHumidityPct: dto.airHumidityPct ?? null,
        qualityFlag,
        notes: dto.notes?.trim() || null,
        measuredAt: dto.measuredAt ? new Date(dto.measuredAt) : new Date(),
      },
      include: {
        zone: { select: { id: true, code: true, name: true } },
        device: { select: { id: true, deviceCode: true, name: true } },
      },
    });

    await this.prisma.sensorDevice.update({
      where: { id: device.id },
      data: { lastSeenAt: new Date(), status: SensorDeviceStatus.ONLINE },
    });

    // Automatic non-duplicate alert if soil moisture is critically low or reading is outlier (FR-19, FR-41)
    if (
      qualityFlag === ReadingQualityFlag.OUTLIER ||
      (dto.soilMoisturePct !== undefined && dto.soilMoisturePct < 38)
    ) {
      const alertTitle =
        qualityFlag === ReadingQualityFlag.OUTLIER
          ? `قراءة شاذة من الحساس ${device.deviceCode} — ${device.zone.code}`
          : `انخفاض حرج لرطوبة التربة (${dto.soilMoisturePct}%) — ${device.zone.code}`;

      const recentSame = await this.prisma.alert.findFirst({
        where: {
          farmId: device.farmId,
          title: alertTitle,
          status: AlertStatus.UNREAD,
        },
      });
      if (!recentSame) {
        await this.prisma.alert.create({
          data: {
            farmId: device.farmId,
            title: alertTitle,
            reason:
              qualityFlag === ReadingQualityFlag.OUTLIER
                ? 'القراءة المسجّلة خارج النطاق الفيزيائي المتوقع؛ يلزم فحص الحساس ومعايرته.'
                : `انخفضت رطوبة التربة في ${device.zone.name} دون الحد الآمن 38%؛ يُنصح بمراجعة الري وفحص التنقيط.`,
            priority: PriorityLevel.HIGH,
            status: AlertStatus.UNREAD,
          },
        });
      }
    }

    await this.audit.log({
      farmId: device.farmId,
      actorId: user.id,
      action: 'SENSOR_READING_RECORDED',
      resourceType: 'SensorReading',
      resourceId: reading.id,
      details: {
        deviceCode: device.deviceCode,
        soilMoisturePct: dto.soilMoisturePct,
        qualityFlag,
      },
    });

    return reading;
  }

  async recordWeather(dto: CreateWeatherRecordDto, user: AuthenticatedUser) {
    await this.farmAccess.assertFarmAccess(user, dto.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    const record = await this.prisma.weatherRecord.create({
      data: {
        farmId: dto.farmId,
        recordType: dto.recordType ?? WeatherRecordType.OBSERVATION,
        source: dto.source?.trim() || 'محطة طقس المزرعة',
        tempC: dto.tempC,
        humidityPct: dto.humidityPct,
        windSpeedKmh: dto.windSpeedKmh ?? null,
        rainProbPct: dto.rainProbPct ?? 0,
        rainMm: dto.rainMm ?? 0,
        conditionText: dto.conditionText.trim(),
        observedAt: dto.observedAt ? new Date(dto.observedAt) : new Date(),
      },
    });

    await this.audit.log({
      farmId: dto.farmId,
      actorId: user.id,
      action: 'WEATHER_RECORD_CREATED',
      resourceType: 'WeatherRecord',
      resourceId: record.id,
      details: { tempC: dto.tempC, conditionText: dto.conditionText },
    });

    return record;
  }
}
