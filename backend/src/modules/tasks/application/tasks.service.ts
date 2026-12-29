import { Injectable, NotFoundException } from '@nestjs/common';
import { CaseFollowUpStatus, FarmRole, TaskStatus } from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { MailService } from '../../../infrastructure/mail/mail.service';
import { CreateFarmOperationDto, CreateTaskDto, UpdateTaskDto } from './dto/task.dto';
import { TasksRepository } from '../infrastructure/tasks.repository';

@Injectable()
export class TasksService {
  constructor(
    private readonly tasksRepo: TasksRepository,
    private readonly farmAccess: FarmAccessService,
    private readonly audit: AuditService,
    private readonly mail: MailService,
  ) {}

  async findAll(
    user: AuthenticatedUser,
    query: { farmId?: string; caseId?: string; status?: TaskStatus; search?: string },
  ) {
    if (query.farmId) {
      await this.farmAccess.assertFarmAccess(user, query.farmId);
      return this.tasksRepo.findAll({ farmIds: null, ...query });
    }
    const farmIds = await this.farmAccess.getAuthorizedFarmIds(user);
    return this.tasksRepo.findAll({ farmIds, ...query });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const task = await this.tasksRepo.findById(id);
    if (!task) throw new NotFoundException('المهمة المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, task.farmId);
    return task;
  }

  async create(dto: CreateTaskDto, user: AuthenticatedUser) {
    const farmCase = await this.tasksRepo.findCaseById(dto.caseId);
    if (!farmCase) {
      throw new NotFoundException('الحالة الزراعية المرتبطة غير موجودة.');
    }
    await this.farmAccess.assertFarmAccess(user, farmCase.farmId, [FarmRole.SUPERVISOR]);

    const count = await this.tasksRepo.countAll();
    const taskCode = `TASK-${String(100 + count + 1).padStart(3, '0')}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`;

    const task = await this.tasksRepo.create({
      taskCode,
      farmId: farmCase.farmId,
      caseId: farmCase.id,
      assigneeId: dto.assigneeId ?? user.id,
      assignedById: user.id,
      title: dto.title.trim(),
      instructions: dto.instructions?.trim(),
      dueDate: new Date(dto.dueDate),
      status: TaskStatus.PENDING,
    });

    if (
      farmCase.followUpStatus === CaseFollowUpStatus.OPEN ||
      farmCase.followUpStatus === CaseFollowUpStatus.REOPENED
    ) {
      await this.tasksRepo.updateCaseStatus(farmCase.id, CaseFollowUpStatus.ASSIGNED);
    }

    await this.audit.log({
      actorId: user.id,
      farmId: farmCase.farmId,
      action: 'ASSIGN_TASK',
      resourceType: 'FieldTask',
      resourceId: task.id,
      details: { taskCode: task.taskCode, caseId: farmCase.id, dueDate: dto.dueDate },
    });

    if (task.assignee?.email) {
      await this.mail.send({
        farmId: farmCase.farmId,
        triggeredById: user.id,
        recipientEmail: task.assignee.email,
        recipientName: task.assignee.fullName,
        subject: `إسناد مهمة متابعة ميدانية: ${task.title} (${task.taskCode})`,
        bodyText: `تم إسناد المهمة الميدانية ${task.taskCode} المرتبطة بالحالة ${farmCase.caseCode}.\nالموعد المستهدف: ${new Date(dto.dueDate).toLocaleDateString('ar-YE')}\nالتعليمات: ${dto.instructions?.trim() || 'يرجى متابعة الشجرة وتوثيق النتيجة.'}`,
        eventType: 'TASK_ASSIGNED',
        resourceType: 'FieldTask',
        resourceId: task.id,
      });
    }

    return task;
  }

  async update(id: string, dto: UpdateTaskDto, user: AuthenticatedUser) {
    const existing = await this.tasksRepo.findById(id);
    if (!existing) throw new NotFoundException('المهمة المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [FarmRole.SUPERVISOR]);

    const updated = await this.tasksRepo.update(id, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.instructions !== undefined ? { instructions: dto.instructions.trim() } : {}),
      ...(dto.dueDate !== undefined ? { dueDate: new Date(dto.dueDate) } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.completionNotes !== undefined
        ? { completionNotes: dto.completionNotes.trim() }
        : {}),
      ...(dto.status === TaskStatus.DONE ? { completedAt: new Date() } : {}),
    });

    if (dto.status === TaskStatus.IN_PROGRESS && existing.case.followUpStatus !== CaseFollowUpStatus.CLOSED) {
      await this.tasksRepo.updateCaseStatus(existing.caseId, CaseFollowUpStatus.IN_PROGRESS);
    } else if (dto.status === TaskStatus.DONE && existing.case.followUpStatus !== CaseFollowUpStatus.CLOSED) {
      await this.tasksRepo.updateCaseStatus(
        existing.caseId,
        CaseFollowUpStatus.AWAITING_REINSPECT,
      );
    }

    await this.audit.log({
      actorId: user.id,
      farmId: existing.farmId,
      action: 'UPDATE_TASK',
      resourceType: 'FieldTask',
      resourceId: id,
      details: { status: updated.status },
    });

    return updated;
  }

  async remove(id: string, user: AuthenticatedUser) {
    const existing = await this.tasksRepo.findById(id);
    if (!existing) throw new NotFoundException('المهمة المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [FarmRole.SUPERVISOR]);
    await this.tasksRepo.delete(id);
    return { deleted: true, id };
  }

  async listOperations(user: AuthenticatedUser, farmId?: string) {
    if (farmId) {
      await this.farmAccess.assertFarmAccess(user, farmId);
      return this.tasksRepo.listOperations(null, farmId);
    }
    const farmIds = await this.farmAccess.getAuthorizedFarmIds(user);
    return this.tasksRepo.listOperations(farmIds);
  }

  async createOperation(dto: CreateFarmOperationDto, user: AuthenticatedUser) {
    await this.farmAccess.assertFarmAccess(user, dto.farmId, [FarmRole.SUPERVISOR]);
    const op = await this.tasksRepo.createOperation({
      farmId: dto.farmId,
      zoneId: dto.zoneId,
      treeId: dto.treeId ?? null,
      caseId: dto.caseId ?? null,
      executorId: user.id,
      operationType: dto.operationType,
      quantity: dto.quantity,
      unit: dto.unit?.trim(),
      notes: dto.notes?.trim(),
    });

    await this.audit.log({
      actorId: user.id,
      farmId: dto.farmId,
      action: 'LOG_OPERATION',
      resourceType: 'FarmOperation',
      resourceId: op.id,
      details: { operationType: op.operationType },
    });

    return op;
  }
}
