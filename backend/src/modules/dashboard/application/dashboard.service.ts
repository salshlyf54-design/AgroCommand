import { Injectable } from '@nestjs/common';
import { AlertStatus, CaseFollowUpStatus, SystemRole, TaskStatus } from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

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

    const [
      totalRegisteredUsers,
      totalFarms,
      totalZones,
      totalTrees,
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
      recentActivities,
      zonesBreakdown,
    ] = await Promise.all([
      user.systemRole === SystemRole.ADMIN ? this.prisma.user.count() : Promise.resolve(null),
      this.prisma.farm.count({ where: farmEntityFilter }),
      this.prisma.agriculturalZone.count({ where: farmFilter }),
      this.prisma.tree.count({ where: farmFilter }),
      this.prisma.inspection.findMany({
        where: { ...farmFilter, treeId: { not: null } },
        select: { treeId: true },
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
          tree: { select: { id: true, treeCode: true } },
          inspection: { select: { id: true, observationText: true, capturedAt: true } },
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
          _count: { select: { trees: true, inspections: true } },
          cases: {
            where: { followUpStatus: { not: CaseFollowUpStatus.CLOSED } },
            select: { id: true },
          },
        },
        orderBy: { code: 'asc' },
      }),
    ]);

    const inspectedTreesCount = inspectedTreeGroups.length;
    const inspectionCoveragePercent =
      totalTrees > 0 ? Math.round((inspectedTreesCount / totalTrees) * 1000) / 10 : 0;

    return {
      generatedAt: new Date().toISOString(),
      metrics: {
        totalRegisteredUsers,
        totalFarms,
        totalZones,
        totalTrees,
        inspectedTreesCount,
        inspectionCoveragePercent,
        totalInspections,
        openCasesCount,
        closedCasesCount,
        totalCasesCount: openCasesCount + closedCasesCount,
        totalTasksCount,
        completedTasksCount,
        overdueTasksCount,
        unreadAlertsCount,
      },
      zonesBreakdown: zonesBreakdown.map((z) => ({
        id: z.id,
        code: z.code,
        name: z.name,
        farmName: z.farm.name,
        treesCount: z._count.trees,
        inspectionsCount: z._count.inspections,
        openCasesCount: z.cases.length,
      })),
      recentCases,
      recentTasks,
      recentActivities,
    };
  }
}
