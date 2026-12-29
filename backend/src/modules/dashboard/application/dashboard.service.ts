import { Injectable } from '@nestjs/common';
import {
  AlertStatus,
  CaseFollowUpStatus,
  DroneMissionStatus,
  HealthStatus,
  SensorDeviceStatus,
  SystemRole,
  TaskStatus,
  WeatherRecordType,
} from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { CITRUS_SYMPTOM_CATALOG } from '../../inspections/domain/symptom-catalog';

const HEALTH_WEIGHT: Record<HealthStatus, number> = {
  HEALTHY: 100,
  ATTENTION: 76,
  WARNING: 52,
  CRITICAL: 22,
};

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly farmAccess: FarmAccessService,
  ) {}

  async getSummary(user: AuthenticatedUser, farmId?: string) {
    let farmScope: { in: string[] } | string | undefined;

    if (farmId) {
      await this.farmAccess.assertFarmAccess(user, farmId);
      farmScope = farmId;
    } else {
      const authorizedIds = await this.farmAccess.getAuthorizedFarmIds(user);
      if (authorizedIds !== null) {
        farmScope = { in: authorizedIds };
      }
    }

    const farmFilter = farmScope ? { farmId: farmScope } : {};
    const farmEntityFilter = farmScope ? { id: farmScope } : {};

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalRegisteredUsers,
      totalFarms,
      totalZones,
      allTrees,
      inspectedTreeGroups,
      totalInspections,
      openCasesCount,
      closedCasesCount,
      totalTasksCount,
      completedTasksCount,
      overdueTasksCount,
      unreadAlertsCount,
      recentCases,
      recentTasks,
      recentObservations,
      recentAlerts,
      recentActivities,
      zonesBreakdown,
      last7dInspections,
      last7dCases,
      allObservationsForAtlas,
      sensorDevices,
      latestSensorReadings,
      latestWeather,
      droneMissions,
      priorityTrees,
    ] = await Promise.all([
      user.systemRole === SystemRole.ADMIN ? this.prisma.user.count() : Promise.resolve(null),
      this.prisma.farm.count({ where: farmEntityFilter }),
      this.prisma.agriculturalZone.count({ where: farmFilter }),
      this.prisma.tree.findMany({
        where: farmFilter,
        select: { id: true, zoneId: true, healthStatus: true, ageYears: true },
      }),
      this.prisma.inspection.findMany({
        where: { ...farmFilter, treeId: { not: null } },
        select: { treeId: true, zoneId: true },
        distinct: ['treeId'],
      }),
      this.prisma.inspection.count({ where: farmFilter }),
      this.prisma.agriculturalCase.count({
        where: { ...farmFilter, followUpStatus: { not: CaseFollowUpStatus.CLOSED } },
      }),
      this.prisma.agriculturalCase.count({
        where: { ...farmFilter, followUpStatus: CaseFollowUpStatus.CLOSED },
      }),
      this.prisma.fieldTask.count({ where: farmFilter }),
      this.prisma.fieldTask.count({ where: { ...farmFilter, status: TaskStatus.DONE } }),
      this.prisma.fieldTask.count({
        where: {
          ...farmFilter,
          status: { not: TaskStatus.DONE },
          dueDate: { lt: new Date() },
        },
      }),
      this.prisma.alert.count({ where: { ...farmFilter, status: AlertStatus.UNREAD } }),
      this.prisma.agriculturalCase.findMany({
        where: farmFilter,
        include: {
          farm: { select: { id: true, name: true } },
          zone: { select: { id: true, code: true, name: true } },
          tree: { select: { id: true, treeCode: true, healthStatus: true } },
          inspection: {
            select: { id: true, observationText: true, symptoms: true, capturedAt: true },
          },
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
        take: 8,
      }),
      this.prisma.fieldTask.findMany({
        where: farmFilter,
        include: {
          farm: { select: { id: true, name: true } },
          case: {
            select: {
              id: true,
              caseCode: true,
              title: true,
              tree: { select: { id: true, treeCode: true } },
            },
          },
          assignee: { select: { id: true, fullName: true } },
        },
        orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
        take: 8,
      }),
      this.prisma.inspection.findMany({
        where: farmFilter,
        include: {
          farm: { select: { id: true, name: true } },
          zone: { select: { id: true, code: true, name: true } },
          tree: { select: { id: true, treeCode: true, healthStatus: true } },
          inspector: { select: { id: true, fullName: true } },
        },
        orderBy: { capturedAt: 'desc' },
        take: 6,
      }),
      this.prisma.alert.findMany({
        where: farmFilter,
        include: {
          farm: { select: { id: true, name: true } },
          case: { select: { id: true, caseCode: true, title: true } },
        },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        take: 6,
      }),
      this.prisma.auditLog.findMany({
        where: farmScope ? { farmId: farmScope } : {},
        include: {
          actor: { select: { id: true, fullName: true } },
          farm: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.agriculturalZone.findMany({
        where: farmFilter,
        include: {
          farm: { select: { id: true, name: true } },
          trees: { select: { id: true, healthStatus: true } },
          _count: { select: { trees: true, inspections: true } },
          cases: {
            where: { followUpStatus: { not: CaseFollowUpStatus.CLOSED } },
            select: { id: true },
          },
        },
        orderBy: { code: 'asc' },
      }),
      this.prisma.inspection.findMany({
        where: { ...farmFilter, capturedAt: { gte: sevenDaysAgo } },
        select: { capturedAt: true },
      }),
      this.prisma.agriculturalCase.findMany({
        where: { ...farmFilter, openedAt: { gte: sevenDaysAgo } },
        select: { openedAt: true, followUpStatus: true },
      }),
      this.prisma.inspection.findMany({
        where: farmFilter,
        select: { observationText: true, symptoms: true },
      }),
      this.prisma.sensorDevice.findMany({
        where: farmFilter,
        select: { id: true, zoneId: true, status: true, lastSeenAt: true },
      }),
      this.prisma.sensorReading.findMany({
        where: farmFilter,
        orderBy: { measuredAt: 'desc' },
        take: 25,
        select: {
          zoneId: true,
          soilMoisturePct: true,
          soilPh: true,
          soilTempC: true,
          airHumidityPct: true,
          qualityFlag: true,
          measuredAt: true,
        },
      }),
      this.prisma.weatherRecord.findFirst({
        where: { ...farmFilter, recordType: WeatherRecordType.OBSERVATION },
        orderBy: { observedAt: 'desc' },
      }),
      this.prisma.droneMission.findMany({
        where: farmFilter,
        select: { id: true, missionCode: true, status: true, capturedImagesCount: true },
      }),
      this.prisma.tree.findMany({
        where: {
          ...farmFilter,
          healthStatus: { in: [HealthStatus.CRITICAL, HealthStatus.WARNING, HealthStatus.ATTENTION] },
        },
        include: {
          zone: { select: { id: true, code: true, name: true } },
          farm: { select: { id: true, name: true } },
          _count: { select: { cases: true, inspections: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 6,
      }),
    ]);

    const totalTrees = allTrees.length;
    const inspectedTreesCount = inspectedTreeGroups.length;
    const inspectionCoveragePercent =
      totalTrees > 0 ? Math.round((inspectedTreesCount / totalTrees) * 1000) / 10 : 0;

    // Live overall farm health score computed from PostgreSQL tree health states
    const overallHealthPercent =
      totalTrees > 0
        ? Math.round(
            allTrees.reduce((acc, t) => acc + HEALTH_WEIGHT[t.healthStatus], 0) / totalTrees,
          )
        : 100;

    // Live health & age distributions
    const healthDistribution = {
      HEALTHY: allTrees.filter((t) => t.healthStatus === HealthStatus.HEALTHY).length,
      ATTENTION: allTrees.filter((t) => t.healthStatus === HealthStatus.ATTENTION).length,
      WARNING: allTrees.filter((t) => t.healthStatus === HealthStatus.WARNING).length,
      CRITICAL: allTrees.filter((t) => t.healthStatus === HealthStatus.CRITICAL).length,
    };

    const ageDistribution = {
      young: allTrees.filter((t) => t.ageYears !== null && Number(t.ageYears) <= 3).length,
      medium: allTrees.filter(
        (t) => t.ageYears !== null && Number(t.ageYears) > 3 && Number(t.ageYears) <= 7,
      ).length,
      mature: allTrees.filter((t) => t.ageYears !== null && Number(t.ageYears) > 7).length,
      unspecified: allTrees.filter((t) => t.ageYears === null).length,
    };

    // Live 7-day trend derived from actual PostgreSQL records
    const sevenDayTrend = Array.from({ length: 7 }).map((_, idx) => {
      const day = new Date(sevenDaysAgo);
      day.setDate(sevenDaysAgo.getDate() + idx);
      const key = day.toISOString().slice(0, 10);
      const inspectionsOnDay = last7dInspections.filter(
        (i) => i.capturedAt.toISOString().slice(0, 10) === key,
      ).length;
      const casesOnDay = last7dCases.filter(
        (c) => c.openedAt.toISOString().slice(0, 10) === key,
      ).length;
      // Reflect live health score with minor daily activity pressure from newly opened cases
      const dailyScore = Math.max(
        20,
        Math.min(100, overallHealthPercent - casesOnDay * 3 + (inspectionsOnDay > 0 ? 1 : 0)),
      );
      return {
        date: key,
        label: day.toLocaleDateString('ar-YE', { month: 'short', day: 'numeric' }),
        inspectionsCount: inspectionsOnDay,
        casesOpenedCount: casesOnDay,
        healthScore: idx === 6 ? overallHealthPercent : dailyScore,
      };
    });

    // Live inspected-tree counts per zone
    const inspectedByZone = new Map<string, number>();
    for (const grp of inspectedTreeGroups) {
      inspectedByZone.set(grp.zoneId, (inspectedByZone.get(grp.zoneId) ?? 0) + 1);
    }

    // Visual disease atlas with live observed counts from PostgreSQL
    const diseaseAtlas = CITRUS_SYMPTOM_CATALOG.map((item) => {
      const keyword = item.label.split(' ')[0];
      const matchesCount = allObservationsForAtlas.filter(
        (obs) =>
          obs.symptoms.some((s) => s.includes(keyword) || item.label.includes(s)) ||
          obs.observationText.includes(keyword),
      ).length;
      return {
        ...item,
        observedCount: matchesCount,
      };
    });

    // Latest soil telemetry per zone from PostgreSQL
    const latestSoilByZone = new Map<
      string,
      { soilMoisturePct: number | null; soilPh: number | null; soilTempC: number | null; measuredAt: Date }
    >();
    for (const r of latestSensorReadings) {
      if (!latestSoilByZone.has(r.zoneId)) {
        latestSoilByZone.set(r.zoneId, {
          soilMoisturePct: r.soilMoisturePct !== null ? Number(r.soilMoisturePct) : null,
          soilPh: r.soilPh !== null ? Number(r.soilPh) : null,
          soilTempC: r.soilTempC !== null ? Number(r.soilTempC) : null,
          measuredAt: r.measuredAt,
        });
      }
    }

    const moistureVals = Array.from(latestSoilByZone.values())
      .map((x) => x.soilMoisturePct)
      .filter((v): v is number => v !== null);
    const avgSoilMoisturePct =
      moistureVals.length > 0
        ? Math.round((moistureVals.reduce((a, b) => a + b, 0) / moistureVals.length) * 10) / 10
        : null;

    const phVals = Array.from(latestSoilByZone.values())
      .map((x) => x.soilPh)
      .filter((v): v is number => v !== null);
    const avgSoilPh =
      phVals.length > 0
        ? Math.round((phVals.reduce((a, b) => a + b, 0) / phVals.length) * 100) / 100
        : null;

    const enrichedZones = zonesBreakdown.map((z) => {
      const zTreesCount = z.trees.length;
      const zInspected = inspectedByZone.get(z.id) ?? 0;
      const zCoverage =
        zTreesCount > 0 ? Math.round((zInspected / zTreesCount) * 1000) / 10 : 0;
      const zHealthScore =
        zTreesCount > 0
          ? Math.round(
              z.trees.reduce((acc, t) => acc + HEALTH_WEIGHT[t.healthStatus], 0) /
                zTreesCount,
            )
          : 100;
      const healthyTreesCount = z.trees.filter(
        (t) => t.healthStatus === HealthStatus.HEALTHY,
      ).length;
      const soil = latestSoilByZone.get(z.id);
      return {
        id: z.id,
        farmId: z.farmId,
        code: z.code,
        name: z.name,
        farmName: z.farm.name,
        areaSqm: z.areaSqm ? Number(z.areaSqm) : null,
        soilType: z.soilType,
        treesCount: zTreesCount,
        healthyTreesCount,
        inspectedTreesCount: zInspected,
        coveragePercent: zCoverage,
        healthScorePercent: zHealthScore,
        inspectionsCount: z._count.inspections,
        openCasesCount: z.cases.length,
        latestSoilMoisturePct: soil?.soilMoisturePct ?? null,
        latestSoilPh: soil?.soilPh ?? null,
        latestSoilTempC: soil?.soilTempC ?? null,
      };
    });

    // Spatial Case Clustering indicator (FR-40) — guides field inspection without claiming disease spread
    const spatialClusters = [...enrichedZones]
      .filter((z) => z.openCasesCount > 0)
      .sort((a, b) => b.openCasesCount - a.openCasesCount || a.healthScorePercent - b.healthScorePercent)
      .map((z) => ({
        zoneId: z.id,
        zoneCode: z.code,
        zoneName: z.name,
        openCasesCount: z.openCasesCount,
        healthScorePercent: z.healthScorePercent,
        soilMoisturePct: z.latestSoilMoisturePct,
        clusterLevel:
          z.openCasesCount >= 3 || z.healthScorePercent < 78
            ? 'HIGH'
            : z.openCasesCount >= 2
            ? 'MEDIUM'
            : 'LOW',
      }));

    // Suggested Field Inspection Priority Queue (FR-36)
    const statusWeight: Record<HealthStatus, number> = {
      CRITICAL: 4,
      WARNING: 3,
      ATTENTION: 2,
      HEALTHY: 1,
    };
    const inspectionPriorities = [...priorityTrees]
      .sort((a, b) => statusWeight[b.healthStatus] - statusWeight[a.healthStatus])
      .slice(0, 5)
      .map((t) => ({
        treeId: t.id,
        treeCode: t.treeCode,
        zoneId: t.zone.id,
        zoneCode: t.zone.code,
        farmName: t.farm.name,
        healthStatus: t.healthStatus,
        casesCount: t._count.cases,
        reason:
          t.healthStatus === HealthStatus.CRITICAL
            ? 'حالة حرجة تتطلب أولوية فحص ميداني فورية'
            : t.healthStatus === HealthStatus.WARNING
            ? 'أعراض نشطة تستدعي متابعة ومقارنة ميدانية'
            : 'تحتاج فحصًا وقائيًا للتأكد من استقرار النمو',
      }));

    return {
      generatedAt: new Date().toISOString(),
      metrics: {
        totalRegisteredUsers,
        totalFarms,
        totalZones,
        totalTrees,
        inspectedTreesCount,
        inspectionCoveragePercent,
        overallHealthPercent,
        totalInspections,
        openCasesCount,
        closedCasesCount,
        totalCasesCount: openCasesCount + closedCasesCount,
        totalTasksCount,
        completedTasksCount,
        overdueTasksCount,
        unreadAlertsCount,
      },
      soilAndWeather: {
        avgSoilMoisturePct,
        avgSoilPh,
        onlineSensorsCount: sensorDevices.filter((d) => d.status === SensorDeviceStatus.ONLINE).length,
        totalSensorsCount: sensorDevices.length,
        currentWeather: latestWeather
          ? {
              tempC: Number(latestWeather.tempC),
              humidityPct: Number(latestWeather.humidityPct),
              windSpeedKmh: latestWeather.windSpeedKmh !== null ? Number(latestWeather.windSpeedKmh) : null,
              rainProbPct: latestWeather.rainProbPct ?? 0,
              conditionText: latestWeather.conditionText,
              observedAt: latestWeather.observedAt,
            }
          : null,
        totalDroneMissions: droneMissions.length,
        activeDroneMissions: droneMissions.filter(
          (m) => m.status === DroneMissionStatus.IN_FLIGHT || m.status === DroneMissionStatus.PREFLIGHT_OK,
        ).length,
        completedDroneMissions: droneMissions.filter((m) => m.status === DroneMissionStatus.COMPLETED).length,
      },
      healthDistribution,
      ageDistribution,
      sevenDayTrend,
      diseaseAtlas,
      zonesBreakdown: enrichedZones,
      spatialClusters,
      inspectionPriorities,
      recentCases,
      recentTasks,
      recentObservations,
      recentAlerts,
      recentActivities,
    };
  }
}
