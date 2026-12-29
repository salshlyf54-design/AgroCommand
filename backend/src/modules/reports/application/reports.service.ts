import { Injectable, NotFoundException } from '@nestjs/common';
import { AlertStatus, CaseFollowUpStatus, FarmRole, TaskStatus } from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { CreateReportDto } from './dto/report.dto';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly farmAccess: FarmAccessService,
    private readonly audit: AuditService,
  ) {}

  async findAll(user: AuthenticatedUser, farmId?: string) {
    if (farmId) {
      await this.farmAccess.assertFarmAccess(user, farmId);
    }
    const farmIds = farmId ? [farmId] : await this.farmAccess.getAuthorizedFarmIds(user);
    return this.prisma.report.findMany({
      where: farmIds !== null ? { farmId: { in: farmIds } } : {},
      include: {
        farm: { select: { id: true, name: true, location: true } },
        case: { select: { id: true, caseCode: true, title: true } },
        createdBy: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const report = await this.prisma.report.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true, location: true } },
        case: { select: { id: true, caseCode: true, title: true } },
        createdBy: { select: { id: true, fullName: true } },
      },
    });
    if (!report) throw new NotFoundException('التقرير المطلوب غير موجود.');
    await this.farmAccess.assertFarmAccess(user, report.farmId);
    return report;
  }

  async create(dto: CreateReportDto, user: AuthenticatedUser) {
    await this.farmAccess.assertFarmAccess(user, dto.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    const farm = await this.prisma.farm.findUnique({
      where: { id: dto.farmId },
      include: { owner: { select: { fullName: true } } },
    });
    if (!farm) throw new NotFoundException('المزرعة غير موجودة.');

    const periodFilter =
      dto.periodStart || dto.periodEnd
        ? {
            gte: dto.periodStart ? new Date(dto.periodStart) : undefined,
            lte: dto.periodEnd ? new Date(dto.periodEnd) : undefined,
          }
        : undefined;

    const [treesCount, inspections, cases, tasks, followUps] = await Promise.all([
      this.prisma.tree.count({ where: { farmId: dto.farmId } }),
      this.prisma.inspection.findMany({
        where: {
          farmId: dto.farmId,
          ...(periodFilter ? { capturedAt: periodFilter } : {}),
        },
        include: {
          tree: { select: { treeCode: true } },
          zone: { select: { code: true } },
          inspector: { select: { fullName: true } },
        },
        orderBy: { capturedAt: 'desc' },
      }),
      this.prisma.agriculturalCase.findMany({
        where: {
          farmId: dto.farmId,
          ...(dto.caseId ? { id: dto.caseId } : {}),
        },
        include: {
          tree: { select: { treeCode: true } },
          recommendations: { select: { actionText: true, scientificSource: true, reviewStatus: true } },
          followUps: { select: { outcome: true, comparisonNotes: true, reviewedAt: true } },
        },
        orderBy: { openedAt: 'desc' },
      }),
      this.prisma.fieldTask.findMany({
        where: { farmId: dto.farmId },
        include: { assignee: { select: { fullName: true } } },
      }),
      this.prisma.followUpReview.count({ where: { farmId: dto.farmId } }),
    ]);

    const distinctTrees = new Set(inspections.map((i) => i.treeId).filter(Boolean)).size;
    const coveragePercent =
      treesCount > 0 ? Math.round((distinctTrees / treesCount) * 1000) / 10 : 0;
    const openCases = cases.filter((c) => c.followUpStatus !== CaseFollowUpStatus.CLOSED).length;
    const closedCases = cases.filter((c) => c.followUpStatus === CaseFollowUpStatus.CLOSED).length;
    const completedTasks = tasks.filter((t) => t.status === TaskStatus.DONE).length;

    const count = await this.prisma.report.count();
    const reportCode = `RPT-${String(3050 + count + 1)}`;

    const snapshotJson = {
      generatedAt: new Date().toISOString(),
      farmName: farm.name,
      farmLocation: farm.location,
      ownerName: farm.owner.fullName,
      totalTrees: treesCount,
      inspectedTrees: distinctTrees,
      coveragePercent,
      totalInspections: inspections.length,
      openCases,
      closedCases,
      totalTasks: tasks.length,
      completedTasks,
      followUpsCount: followUps,
      casesSummary: cases.map((c) => ({
        caseCode: c.caseCode,
        title: c.title,
        treeCode: c.tree?.treeCode ?? null,
        priority: c.priority,
        followUpStatus: c.followUpStatus,
        closeReason: c.closeReason,
        recommendationsCount: c.recommendations.length,
        followUpsCount: c.followUps.length,
      })),
      recentObservations: inspections.slice(0, 10).map((i) => ({
        treeCode: i.tree?.treeCode ?? null,
        zoneCode: i.zone.code,
        observationText: i.observationText,
        inspector: i.inspector.fullName,
        capturedAt: i.capturedAt,
      })),
    };

    const report = await this.prisma.report.create({
      data: {
        reportCode,
        version: 1,
        farmId: dto.farmId,
        caseId: dto.caseId ?? null,
        createdById: user.id,
        title: dto.title.trim(),
        periodStart: dto.periodStart ? new Date(dto.periodStart) : null,
        periodEnd: dto.periodEnd ? new Date(dto.periodEnd) : null,
        snapshotJson,
      },
      include: {
        farm: { select: { id: true, name: true, location: true } },
        createdBy: { select: { id: true, fullName: true } },
      },
    });

    await this.audit.log({
      actorId: user.id,
      farmId: dto.farmId,
      action: 'CREATE_REPORT',
      resourceType: 'Report',
      resourceId: report.id,
      details: { reportCode: report.reportCode },
    });

    return report;
  }

  async listAlerts(user: AuthenticatedUser, farmId?: string) {
    if (farmId) {
      await this.farmAccess.assertFarmAccess(user, farmId);
    }
    const farmIds = farmId ? [farmId] : await this.farmAccess.getAuthorizedFarmIds(user);
    return this.prisma.alert.findMany({
      where: farmIds !== null ? { farmId: { in: farmIds } } : {},
      include: {
        farm: { select: { id: true, name: true } },
        case: { select: { id: true, caseCode: true, title: true, followUpStatus: true } },
        acknowledgedBy: { select: { id: true, fullName: true } },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async acknowledgeAlert(id: string, user: AuthenticatedUser) {
    const alert = await this.prisma.alert.findUnique({ where: { id } });
    if (!alert) throw new NotFoundException('التنبيه المطلوب غير موجود.');
    await this.farmAccess.assertFarmAccess(user, alert.farmId);

    const updated = await this.prisma.alert.update({
      where: { id },
      data: {
        status: AlertStatus.ACKNOWLEDGED,
        acknowledgedById: user.id,
        acknowledgedAt: new Date(),
      },
      include: {
        farm: { select: { id: true, name: true } },
        acknowledgedBy: { select: { id: true, fullName: true } },
      },
    });

    await this.audit.log({
      actorId: user.id,
      farmId: alert.farmId,
      action: 'ACKNOWLEDGE_ALERT',
      resourceType: 'Alert',
      resourceId: id,
    });

    return updated;
  }

  async escalateAlert(id: string, user: AuthenticatedUser) {
    const alert = await this.prisma.alert.findUnique({ where: { id } });
    if (!alert) throw new NotFoundException('التنبيه المطلوب غير موجود.');
    await this.farmAccess.assertFarmAccess(user, alert.farmId);

    const updated = await this.prisma.alert.update({
      where: { id },
      data: {
        status: AlertStatus.ESCALATED,
        escalatedAt: new Date(),
      },
      include: {
        farm: { select: { id: true, name: true } },
        acknowledgedBy: { select: { id: true, fullName: true } },
      },
    });

    await this.audit.log({
      actorId: user.id,
      farmId: alert.farmId,
      action: 'ESCALATE_ALERT',
      resourceType: 'Alert',
      resourceId: id,
    });

    return updated;
  }

  async exportCsv(id: string, user: AuthenticatedUser) {
    const report = await this.findOne(id, user);
    const snap = (report.snapshotJson || {}) as Record<string, any>;
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    const lines: string[] = [
      '\uFEFFرقم التقرير,العنوان,المزرعة,تاريخ الإصدار,إجمالي الأشجار,الأشجار المفحوصة,تغطية الفحص %,الحالات المفتوحة,الحالات المغلقة',
      [
        report.reportCode,
        report.title,
        report.farm.name,
        report.createdAt.toISOString(),
        snap.totalTrees ?? '',
        snap.inspectedTrees ?? '',
        snap.coveragePercent ?? '',
        snap.openCases ?? '',
        snap.closedCases ?? '',
      ]
        .map(esc)
        .join(','),
      '',
      'رمز الحالة,العنوان,الشجرة,الأولوية,حالة المتابعة,التوصيات,المراجعات',
    ];

    const casesList = Array.isArray(snap.casesSummary) ? snap.casesSummary : [];
    for (const c of casesList) {
      lines.push(
        [
          c.caseCode,
          c.title,
          c.treeCode ?? 'المنطقة',
          c.priority,
          c.followUpStatus,
          c.recommendationsCount ?? 0,
          c.followUpsCount ?? 0,
        ]
          .map(esc)
          .join(','),
      );
    }

    await this.audit.log({
      actorId: user.id,
      farmId: report.farmId,
      action: 'EXPORT_REPORT_CSV',
      resourceType: 'Report',
      resourceId: report.id,
      details: { reportCode: report.reportCode },
    });

    return {
      filename: `${report.reportCode}.csv`,
      mimeType: 'text/csv;charset=utf-8',
      content: lines.join('\r\n'),
    };
  }

  async markShared(id: string, user: AuthenticatedUser) {
    const report = await this.findOne(id, user);
    const updated = await this.prisma.report.update({
      where: { id },
      data: {
        sharedCount: { increment: 1 },
        lastSharedAt: new Date(),
      },
      include: {
        farm: { select: { id: true, name: true, location: true } },
        createdBy: { select: { id: true, fullName: true } },
      },
    });

    await this.audit.log({
      actorId: user.id,
      farmId: report.farmId,
      action: 'SHARE_REPORT',
      resourceType: 'Report',
      resourceId: report.id,
      details: { reportCode: report.reportCode, sharedCount: updated.sharedCount },
    });

    return updated;
  }

  async listAuditLogs(user: AuthenticatedUser, farmId?: string) {
    if (farmId) {
      await this.farmAccess.assertFarmAccess(user, farmId);
    }
    const farmIds = farmId ? [farmId] : await this.farmAccess.getAuthorizedFarmIds(user);
    return this.prisma.auditLog.findMany({
      where: farmIds !== null ? { farmId: { in: farmIds } } : {},
      include: {
        actor: { select: { id: true, fullName: true, email: true } },
        farm: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
