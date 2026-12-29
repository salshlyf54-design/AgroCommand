import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DroneMissionStatus,
  FarmRole,
  InspectionMethod,
  PriorityLevel,
} from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { evaluateDronePreflight } from '../domain/drone-preflight.rules';
import { DronesRepository } from '../infrastructure/drones.repository';
import {
  AbortDroneMissionDto,
  CompleteDroneMissionDto,
  CreateDroneMissionDto,
  PreflightCheckDto,
} from './dto/drone.dto';

@Injectable()
export class DronesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: DronesRepository,
    private readonly farmAccess: FarmAccessService,
    private readonly audit: AuditService,
  ) {}

  async listMissions(user: AuthenticatedUser, farmId?: string, zoneId?: string) {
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
    return this.repo.findMissions(farmFilter, zoneId);
  }

  async createMission(dto: CreateDroneMissionDto, user: AuthenticatedUser) {
    await this.farmAccess.assertFarmAccess(user, dto.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    const zone = await this.prisma.agriculturalZone.findUnique({ where: { id: dto.zoneId } });
    if (!zone || zone.farmId !== dto.farmId) {
      throw new BadRequestException('القطاع الزراعي المحدد غير تابع لهذه المزرعة.');
    }

    const count = await this.prisma.droneMission.count();
    const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
    const missionCode = `MSN-${String(count + 101)}-${rand}`;

    const mission = await this.prisma.droneMission.create({
      data: {
        missionCode,
        farmId: dto.farmId,
        zoneId: dto.zoneId,
        operatorId: user.id,
        droneModel: dto.droneModel?.trim() || 'DJI Mavic 3 Multispectral',
        missionTitle: dto.missionTitle.trim(),
        objective: dto.objective?.trim() || null,
        altitudeMeters: dto.altitudeMeters ?? 25,
        batteryStartPct: dto.batteryStartPct ?? 92,
        gpsSatellites: dto.gpsSatellites ?? 14,
        windOk: dto.windOk ?? true,
        preflightChecked: false,
        status: DroneMissionStatus.PLANNED,
        progressPercent: 0,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : new Date(),
        notes: dto.notes?.trim() || null,
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        operator: { select: { id: true, fullName: true } },
      },
    });

    await this.audit.log({
      farmId: dto.farmId,
      actorId: user.id,
      action: 'DRONE_MISSION_PLANNED',
      resourceType: 'DroneMission',
      resourceId: mission.id,
      details: { missionCode, zoneCode: mission.zone.code },
    });

    return mission;
  }

  async runPreflight(id: string, dto: PreflightCheckDto, user: AuthenticatedUser) {
    const mission = await this.repo.findById(id);
    if (!mission) throw new NotFoundException('مهمة الطيران غير موجودة.');

    await this.farmAccess.assertFarmAccess(user, mission.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    const altitudeMeters = dto.altitudeMeters ?? mission.altitudeMeters;
    const evaluation = evaluateDronePreflight({
      batteryStartPct: dto.batteryStartPct,
      gpsSatellites: dto.gpsSatellites,
      windOk: dto.windOk,
      altitudeMeters,
    });

    const updated = await this.prisma.droneMission.update({
      where: { id },
      data: {
        batteryStartPct: dto.batteryStartPct,
        gpsSatellites: dto.gpsSatellites,
        windOk: dto.windOk,
        altitudeMeters,
        preflightChecked: evaluation.passed,
        status: evaluation.passed ? DroneMissionStatus.PREFLIGHT_OK : DroneMissionStatus.PLANNED,
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        operator: { select: { id: true, fullName: true } },
      },
    });

    await this.audit.log({
      farmId: mission.farmId,
      actorId: user.id,
      action: 'DRONE_PREFLIGHT_CHECK',
      resourceType: 'DroneMission',
      resourceId: id,
      details: { passed: evaluation.passed, failures: evaluation.failures },
    });

    return { mission: updated, evaluation };
  }

  async startMission(id: string, user: AuthenticatedUser) {
    const mission = await this.repo.findById(id);
    if (!mission) throw new NotFoundException('مهمة الطيران غير موجودة.');

    await this.farmAccess.assertFarmAccess(user, mission.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    if (!mission.preflightChecked) {
      throw new BadRequestException(
        'يجب إتمام فحص الجاهزية قبل الإقلاع (البطارية وGPS والرياح) بنجاح قبل بدء المهمة.',
      );
    }
    if (mission.status === DroneMissionStatus.COMPLETED) {
      throw new BadRequestException('هذه المهمة مكتملة بالفعل.');
    }

    const updated = await this.prisma.droneMission.update({
      where: { id },
      data: {
        status: DroneMissionStatus.IN_FLIGHT,
        progressPercent: 45,
        startedAt: new Date(),
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        operator: { select: { id: true, fullName: true } },
      },
    });

    await this.audit.log({
      farmId: mission.farmId,
      actorId: user.id,
      action: 'DRONE_MISSION_STARTED',
      resourceType: 'DroneMission',
      resourceId: id,
      details: { missionCode: mission.missionCode },
    });

    return updated;
  }

  async completeMission(id: string, dto: CompleteDroneMissionDto, user: AuthenticatedUser) {
    const mission = await this.repo.findById(id);
    if (!mission) throw new NotFoundException('مهمة الطيران غير موجودة.');

    await this.farmAccess.assertFarmAccess(user, mission.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    const updated = await this.prisma.droneMission.update({
      where: { id },
      data: {
        status: DroneMissionStatus.COMPLETED,
        progressPercent: 100,
        capturedImagesCount: dto.capturedImagesCount,
        completedAt: new Date(),
        notes: dto.notes?.trim() || mission.notes,
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        operator: { select: { id: true, fullName: true } },
      },
    });

    let createdInspectionId: string | null = null;
    if (dto.createAerialInspection) {
      const insp = await this.prisma.inspection.create({
        data: {
          farmId: mission.farmId,
          zoneId: mission.zoneId,
          inspectorId: user.id,
          method: InspectionMethod.DRONE,
          observationText:
            dto.observationSummary?.trim() ||
            `مسح جوي مكتمل (${mission.missionCode}) — ${mission.missionTitle}: تم التقاط ${dto.capturedImagesCount} صورة جوية لتوجيه الفحص الميداني.`,
          symptoms: ['مسح جوي بالدرون'],
          severityEstimate: PriorityLevel.MEDIUM,
          imageRef: '/images/orchard-plot.jpg',
        },
      });
      createdInspectionId = insp.id;
    }

    await this.audit.log({
      farmId: mission.farmId,
      actorId: user.id,
      action: 'DRONE_MISSION_COMPLETED',
      resourceType: 'DroneMission',
      resourceId: id,
      details: {
        capturedImagesCount: dto.capturedImagesCount,
        createdInspectionId,
      },
    });

    return { mission: updated, createdInspectionId };
  }

  async abortMission(id: string, dto: AbortDroneMissionDto, user: AuthenticatedUser) {
    const mission = await this.repo.findById(id);
    if (!mission) throw new NotFoundException('مهمة الطيران غير موجودة.');

    await this.farmAccess.assertFarmAccess(user, mission.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    const updated = await this.prisma.droneMission.update({
      where: { id },
      data: {
        status: DroneMissionStatus.ABORTED,
        notes: `إلغاء/إيقاف آمن: ${dto.reason.trim()}`,
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        operator: { select: { id: true, fullName: true } },
      },
    });

    await this.audit.log({
      farmId: mission.farmId,
      actorId: user.id,
      action: 'DRONE_MISSION_ABORTED',
      resourceType: 'DroneMission',
      resourceId: id,
      details: { reason: dto.reason },
    });

    return updated;
  }
}
