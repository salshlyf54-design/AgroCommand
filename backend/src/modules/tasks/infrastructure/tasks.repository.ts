import { Injectable } from '@nestjs/common';
import { Prisma, TaskStatus } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class TasksRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(params: {
    farmIds: string[] | null;
    farmId?: string;
    caseId?: string;
    status?: TaskStatus;
    search?: string;
  }) {
    return this.prisma.fieldTask.findMany({
      where: {
        ...(params.farmId
          ? { farmId: params.farmId }
          : params.farmIds !== null
          ? { farmId: { in: params.farmIds } }
          : {}),
        ...(params.caseId ? { caseId: params.caseId } : {}),
        ...(params.status ? { status: params.status } : {}),
        ...(params.search
          ? {
              OR: [
                { taskCode: { contains: params.search, mode: 'insensitive' } },
                { title: { contains: params.search, mode: 'insensitive' } },
                { assignee: { fullName: { contains: params.search, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        farm: { select: { id: true, name: true } },
        case: {
          select: {
            id: true,
            caseCode: true,
            title: true,
            followUpStatus: true,
            tree: { select: { id: true, treeCode: true } },
          },
        },
        assignee: { select: { id: true, fullName: true, email: true } },
        assignedBy: { select: { id: true, fullName: true } },
      },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
    });
  }

  findById(id: string) {
    return this.prisma.fieldTask.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true } },
        case: { select: { id: true, caseCode: true, title: true, followUpStatus: true } },
        assignee: { select: { id: true, fullName: true, email: true } },
        assignedBy: { select: { id: true, fullName: true } },
      },
    });
  }

  findCaseById(caseId: string) {
    return this.prisma.agriculturalCase.findUnique({ where: { id: caseId } });
  }

  countAll() {
    return this.prisma.fieldTask.count();
  }

  create(data: Prisma.FieldTaskUncheckedCreateInput) {
    return this.prisma.fieldTask.create({
      data,
      include: {
        farm: { select: { id: true, name: true } },
        case: { select: { id: true, caseCode: true, title: true } },
        assignee: { select: { id: true, fullName: true, email: true } },
      },
    });
  }

  update(id: string, data: Prisma.FieldTaskUpdateInput) {
    return this.prisma.fieldTask.update({
      where: { id },
      data,
      include: {
        farm: { select: { id: true, name: true } },
        case: { select: { id: true, caseCode: true, title: true, followUpStatus: true } },
        assignee: { select: { id: true, fullName: true, email: true } },
      },
    });
  }

  updateCaseStatus(caseId: string, status: Prisma.AgriculturalCaseUpdateInput['followUpStatus']) {
    return this.prisma.agriculturalCase.update({
      where: { id: caseId },
      data: { followUpStatus: status },
    });
  }

  delete(id: string) {
    return this.prisma.fieldTask.delete({ where: { id } });
  }

  listOperations(farmIds: string[] | null, farmId?: string) {
    return this.prisma.farmOperation.findMany({
      where: {
        ...(farmId ? { farmId } : farmIds !== null ? { farmId: { in: farmIds } } : {}),
      },
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        tree: { select: { id: true, treeCode: true } },
        case: { select: { id: true, caseCode: true, title: true } },
        executor: { select: { id: true, fullName: true } },
      },
      orderBy: { executedAt: 'desc' },
    });
  }

  createOperation(data: Prisma.FarmOperationUncheckedCreateInput) {
    return this.prisma.farmOperation.create({
      data,
      include: {
        farm: { select: { id: true, name: true } },
        zone: { select: { id: true, code: true, name: true } },
        tree: { select: { id: true, treeCode: true } },
        executor: { select: { id: true, fullName: true } },
      },
    });
  }
}
