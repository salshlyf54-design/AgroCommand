import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  AlertStatus,
  CaseFollowUpStatus,
  CaseSourceType,
  FarmRole,
  FollowUpOutcome,
  HealthStatus,
  PriorityLevel,
} from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { MailService } from '../../../infrastructure/mail/mail.service';
import {
  CloseCaseDto,
  CreateCaseDto,
  CreateFollowUpDto,
  CreateRecommendationDto,
  ReopenCaseDto,
  ReviewRecommendationDto,
  UpdateCaseDto,
} from './dto/case.dto';
import { CaseDomainRules } from '../domain/case.rules';
import { CasesRepository } from '../infrastructure/cases.repository';

@Injectable()
export class CasesService {
  constructor(
    private readonly casesRepo: CasesRepository,
    private readonly farmAccess: FarmAccessService,
    private readonly audit: AuditService,
    private readonly mail: MailService,
  ) {}

  async findAll(
    user: AuthenticatedUser,
    query: {
      farmId?: string;
      followUpStatus?: CaseFollowUpStatus;
      priority?: PriorityLevel;
      search?: string;
    },
  ) {
    if (query.farmId) {
      await this.farmAccess.assertFarmAccess(user, query.farmId);
      return this.casesRepo.findAll({ farmIds: null, ...query });
    }
    const farmIds = await this.farmAccess.getAuthorizedFarmIds(user);
    return this.casesRepo.findAll({ farmIds, ...query });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const record = await this.casesRepo.findById(id);
    if (!record) throw new NotFoundException('الحالة الزراعية المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, record.farmId);
    return record;
  }

  async create(dto: CreateCaseDto, user: AuthenticatedUser) {
    await this.farmAccess.assertFarmAccess(user, dto.farmId, [FarmRole.SUPERVISOR]);

    const zone = await this.casesRepo.findZone(dto.zoneId);
    if (!zone || zone.farmId !== dto.farmId) {
      throw new BadRequestException('المنطقة الزراعية لا تتبع المزرعة المختارة.');
    }

    if (dto.treeId) {
      const tree = await this.casesRepo.findTree(dto.treeId);
      if (!tree || tree.farmId !== dto.farmId) {
        throw new BadRequestException('الشجرة المحددة لا تتبع المزرعة المختارة.');
      }
    }

    if (dto.inspectionId) {
      const insp = await this.casesRepo.findInspection(dto.inspectionId);
      if (!insp || insp.farmId !== dto.farmId) {
        throw new BadRequestException('الملاحظة/الفحص المرتبط لا يتبع نفس المزرعة.');
      }
    }

    const totalCount = await this.casesRepo.countAll();
    const caseCode = `CASE-${String(100 + totalCount + 1).padStart(3, '0')}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`;

    const created = await this.casesRepo.create({
      caseCode,
      farmId: dto.farmId,
      zoneId: dto.zoneId,
      treeId: dto.treeId ?? null,
      inspectionId: dto.inspectionId ?? null,
      createdById: user.id,
      title: dto.title.trim(),
      description: dto.description?.trim(),
      sourceType: dto.sourceType ?? CaseSourceType.OBSERVATION,
      diagnosisRef: dto.diagnosisRef?.trim() || null,
      healthStatus: dto.healthStatus ?? HealthStatus.ATTENTION,
      priority: dto.priority ?? PriorityLevel.MEDIUM,
      followUpStatus: CaseFollowUpStatus.OPEN,
    });

    if (dto.treeId && dto.healthStatus) {
      await this.casesRepo.updateTreeHealth(dto.treeId, dto.healthStatus);
    }

    await this.casesRepo.createAlert({
      farmId: dto.farmId,
      caseId: created.id,
      title: `حالة زراعية جديدة: ${created.title}`,
      reason: created.description || 'تم فتح حالة زراعية جديدة استنادًا إلى ملاحظة ميدانية وتحتاج متابعة.',
      priority: created.priority,
      status: AlertStatus.UNREAD,
    });

    await this.audit.log({
      actorId: user.id,
      farmId: dto.farmId,
      action: 'OPEN_CASE',
      resourceType: 'AgriculturalCase',
      resourceId: created.id,
      details: { caseCode: created.caseCode, inspectionId: created.inspectionId },
    });

    await this.mail.notifyFarmOwner({
      farmId: dto.farmId,
      triggeredById: user.id,
      subject: `فتح حالة زراعية جديدة: ${created.title} (${created.caseCode})`,
      bodyText: `تم فتح الحالة الزراعية ${created.caseCode} بعنوان "${created.title}" بدرجة أولوية ${created.priority}.\nالتفاصيل: ${created.description || 'استنادًا إلى ملاحظة ميدانية مسجّلة.'}\nيمكنك مراجعة الحالة والمتابعة فورًا من لوحة المالك في AgroCommand.`,
      eventType: 'CASE_OPENED',
      resourceType: 'AgriculturalCase',
      resourceId: created.id,
    });

    return created;
  }

  async update(id: string, dto: UpdateCaseDto, user: AuthenticatedUser) {
    const existing = await this.casesRepo.findById(id);
    if (!existing) throw new NotFoundException('الحالة الزراعية المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.SUPERVISOR,
      FarmRole.REVIEWER,
    ]);

    const updated = await this.casesRepo.update(id, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
      ...(dto.healthStatus !== undefined ? { healthStatus: dto.healthStatus } : {}),
      ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
      ...(dto.followUpStatus !== undefined ? { followUpStatus: dto.followUpStatus } : {}),
    });

    await this.audit.log({
      actorId: user.id,
      farmId: existing.farmId,
      action: 'UPDATE_CASE',
      resourceType: 'AgriculturalCase',
      resourceId: id,
    });
    return updated;
  }

  async closeCase(id: string, dto: CloseCaseDto, user: AuthenticatedUser) {
    const existing = await this.casesRepo.findById(id);
    if (!existing) throw new NotFoundException('الحالة الزراعية المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.SUPERVISOR,
      FarmRole.OWNER,
    ]);

    CaseDomainRules.assertCanClose(existing.followUpStatus);

    const updated = await this.casesRepo.update(id, {
      followUpStatus: CaseFollowUpStatus.CLOSED,
      closedAt: new Date(),
      closeReason: dto.closeReason.trim(),
      ...(dto.finalHealthStatus ? { healthStatus: dto.finalHealthStatus } : {}),
    });

    if (existing.treeId && dto.finalHealthStatus) {
      await this.casesRepo.updateTreeHealth(existing.treeId, dto.finalHealthStatus);
    }

    await this.audit.log({
      actorId: user.id,
      farmId: existing.farmId,
      action: 'CLOSE_CASE',
      resourceType: 'AgriculturalCase',
      resourceId: id,
      details: { closeReason: dto.closeReason.trim() },
    });

    return updated;
  }

  async reopenCase(id: string, dto: ReopenCaseDto, user: AuthenticatedUser) {
    const existing = await this.casesRepo.findById(id);
    if (!existing) throw new NotFoundException('الحالة الزراعية المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.SUPERVISOR,
      FarmRole.OWNER,
    ]);

    CaseDomainRules.assertCanReopen(existing.followUpStatus);

    const updated = await this.casesRepo.update(id, {
      followUpStatus: CaseFollowUpStatus.REOPENED,
      closedAt: null,
      closeReason: `إعادة فتح: ${dto.reason.trim()}`,
    });

    await this.casesRepo.createFollowUp({
      farmId: existing.farmId,
      caseId: id,
      reviewerId: user.id,
      beforeInspectionId: existing.inspectionId ?? null,
      comparisonNotes: `إعادة فتح الحالة: ${dto.reason.trim()}`,
      outcome: FollowUpOutcome.REOPENED,
    });

    await this.audit.log({
      actorId: user.id,
      farmId: existing.farmId,
      action: 'REOPEN_CASE',
      resourceType: 'AgriculturalCase',
      resourceId: id,
      details: { reason: dto.reason.trim() },
    });

    return updated;
  }

  async remove(id: string, user: AuthenticatedUser) {
    const existing = await this.casesRepo.findById(id);
    if (!existing) throw new NotFoundException('الحالة الزراعية المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.SUPERVISOR,
      FarmRole.REVIEWER,
    ]);
    await this.casesRepo.delete(id);
    return { deleted: true, id };
  }

  async addRecommendation(
    caseId: string,
    dto: CreateRecommendationDto,
    user: AuthenticatedUser,
  ) {
    const existing = await this.casesRepo.findById(caseId);
    if (!existing) throw new NotFoundException('الحالة الزراعية غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.SUPERVISOR,
      FarmRole.REVIEWER,
    ]);

    const rec = await this.casesRepo.createRecommendation({
      farmId: existing.farmId,
      caseId,
      createdById: user.id,
      actionText: dto.actionText.trim(),
      reason: dto.reason.trim(),
      scientificSource: dto.scientificSource.trim(),
      applicationConditions: dto.applicationConditions?.trim(),
      priority: dto.priority ?? existing.priority,
    });

    await this.audit.log({
      actorId: user.id,
      farmId: existing.farmId,
      action: 'ADD_RECOMMENDATION',
      resourceType: 'Recommendation',
      resourceId: rec.id,
      details: { caseId },
    });

    return rec;
  }

  async reviewRecommendation(
    caseId: string,
    recommendationId: string,
    dto: ReviewRecommendationDto,
    user: AuthenticatedUser,
  ) {
    const existing = await this.casesRepo.findById(caseId);
    if (!existing) throw new NotFoundException('الحالة الزراعية غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
      FarmRole.REVIEWER,
    ]);

    const rec = await this.casesRepo.findRecommendationById(recommendationId);
    if (!rec || rec.caseId !== caseId) {
      throw new NotFoundException('التوصية المطلوبة غير موجودة ضمن هذه الحالة.');
    }

    return this.casesRepo.updateRecommendationStatus(recommendationId, dto.reviewStatus);
  }

  async addFollowUp(caseId: string, dto: CreateFollowUpDto, user: AuthenticatedUser) {
    const existing = await this.casesRepo.findById(caseId);
    if (!existing) throw new NotFoundException('الحالة الزراعية غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.SUPERVISOR,
      FarmRole.REVIEWER,
    ]);

    const review = await this.casesRepo.createFollowUp({
      farmId: existing.farmId,
      caseId,
      reviewerId: user.id,
      beforeInspectionId: dto.beforeInspectionId ?? existing.inspectionId ?? null,
      afterInspectionId: dto.afterInspectionId ?? null,
      comparisonNotes: dto.comparisonNotes.trim(),
      outcome: dto.outcome,
    });

    if (dto.outcome === FollowUpOutcome.IMPROVED && existing.treeId) {
      await this.casesRepo.updateTreeHealth(existing.treeId, HealthStatus.HEALTHY);
    }

    await this.audit.log({
      actorId: user.id,
      farmId: existing.farmId,
      action: 'RECORD_FOLLOW_UP',
      resourceType: 'FollowUpReview',
      resourceId: review.id,
      details: { caseId, outcome: review.outcome },
    });

    return review;
  }
}
