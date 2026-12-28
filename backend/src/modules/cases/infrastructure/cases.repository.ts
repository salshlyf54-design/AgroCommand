import { Injectable } from '@nestjs/common';
import { CaseFollowUpStatus, PriorityLevel, Prisma } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class CasesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(params: {
    farmIds: string[] | null;
    farmId?: string;
    followUpStatus?: CaseFollowUpStatus;
    priority?: PriorityLevel;
    search?: string;
  }) {
    return this.prisma.agriculturalCase.findMany({
      where: {
        ...(params.farmId
          ? { farmId: params.farmId }
          : params.farmIds !== null
          ? { farmId: { in: params.farmIds } }
          : {}),
        ...(params.followUpStatus ? { followUpStatus: params.followUpStatus } : {}),
        ...(params.priority ? { priority: params.priority } : {}),
        ...(params.search
          ? {
              OR: [
                { caseCode: { contains: params.search, mode: 'insensitive' } },
                { title: { contains: params.search, mode: 'insensitive' } },
                { description: { contains: params.search, mode: 'insensitive' } },
                { tree: { treeCode: { contains: params.search, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        tree: { select: { id: true, treeCode: true, qrCode: true, healthStatus: true } },
        inspection: {
          select: {
            id: true,
            observationText: true,
            symptoms: true,
            method: true,
            capturedAt: true,
          },
        },
        createdBy: { select: { id: true, fullName: true } },
        tasks: {
          include: { assignee: { select: { id: true, fullName: true } } },
          orderBy: { dueDate: 'asc' },
        },
        recommendations: {
          orderBy: { createdAt: 'desc' },
        },
        followUps: {
          include: { reviewer: { select: { id: true, fullName: true } } },
          orderBy: { reviewedAt: 'desc' },
        },
      },
      orderBy: { openedAt: 'desc' },
    });
  }

  findById(id: string) {
    return this.prisma.agriculturalCase.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true, location: true } },
        zone: { select: { id: true, code: true, name: true } },
        tree: { select: { id: true, treeCode: true, qrCode: true, variety: true, healthStatus: true } },
        inspection: {
          include: { inspector: { select: { id: true, fullName: true } } },
        },
        createdBy: { select: { id: true, fullName: true, email: true } },
        recommendations: {
          include: { createdBy: { select: { id: true, fullName: true } } },
          orderBy: { createdAt: 'desc' },
        },
        tasks: {
          include: {
            assignee: { select: { id: true, fullName: true, email: true } },
            assignedBy: { select: { id: true, fullName: true } },
          },
          orderBy: { dueDate: 'asc' },
        },
        followUps: {
          include: {
            reviewer: { select: { id: true, fullName: true } },
            beforeInspection: { select: { id: true, observationText: true, capturedAt: true } },
            afterInspection: { select: { id: true, observationText: true, capturedAt: true } },
          },
          orderBy: { reviewedAt: 'desc' },
        },
        operations: {
          include: { executor: { select: { id: true, fullName: true } } },
          orderBy: { executedAt: 'desc' },
        },
      },
    });
  }

  findZone(id: string) {
    return this.prisma.agriculturalZone.findUnique({ where: { id } });
  }

  findTree(id: string) {
    return this.prisma.tree.findUnique({ where: { id } });
  }

  findInspection(id: string) {
    return this.prisma.inspection.findUnique({ where: { id } });
  }

  countAll() {
    return this.prisma.agriculturalCase.count();
  }

  create(data: Prisma.AgriculturalCaseUncheckedCreateInput) {
    return this.prisma.agriculturalCase.create({
      data,
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        tree: { select: { id: true, treeCode: true, qrCode: true } },
        inspection: { select: { id: true, observationText: true, symptoms: true } },
        createdBy: { select: { id: true, fullName: true } },
      },
    });
  }

  update(id: string, data: Prisma.AgriculturalCaseUpdateInput) {
    return this.prisma.agriculturalCase.update({
      where: { id },
      data,
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        tree: { select: { id: true, treeCode: true, qrCode: true } },
        tasks: true,
        followUps: true,
        recommendations: true,
      },
    });
  }

  delete(id: string) {
    return this.prisma.agriculturalCase.delete({ where: { id } });
  }

  createAlert(data: Prisma.AlertUncheckedCreateInput) {
    return this.prisma.alert.create({ data });
  }

  createRecommendation(data: Prisma.RecommendationUncheckedCreateInput) {
    return this.prisma.recommendation.create({
      data,
      include: { createdBy: { select: { id: true, fullName: true } } },
    });
  }

  updateRecommendationStatus(id: string, reviewStatus: Prisma.RecommendationUpdateInput['reviewStatus']) {
    return this.prisma.recommendation.update({
      where: { id },
      data: { reviewStatus },
    });
  }

  findRecommendationById(id: string) {
    return this.prisma.recommendation.findUnique({ where: { id } });
  }

  createFollowUp(data: Prisma.FollowUpReviewUncheckedCreateInput) {
    return this.prisma.followUpReview.create({
      data,
      include: {
        reviewer: { select: { id: true, fullName: true } },
        beforeInspection: { select: { id: true, observationText: true, capturedAt: true } },
        afterInspection: { select: { id: true, observationText: true, capturedAt: true } },
      },
    });
  }

  updateTreeHealth(treeId: string, healthStatus: Prisma.TreeUpdateInput['healthStatus']) {
    return this.prisma.tree.update({ where: { id: treeId }, data: { healthStatus } });
  }
}
