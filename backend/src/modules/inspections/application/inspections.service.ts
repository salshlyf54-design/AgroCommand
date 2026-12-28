import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FarmRole, InspectionMethod, InspectionStatus } from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { CreateInspectionDto, UpdateInspectionDto } from './dto/inspection.dto';
import { InspectionsRepository } from '../infrastructure/inspections.repository';
import { CITRUS_SYMPTOM_CATALOG } from '../domain/symptom-catalog';

@Injectable()
export class InspectionsService {
  constructor(
    private readonly inspectionsRepo: InspectionsRepository,
    private readonly farmAccess: FarmAccessService,
    private readonly audit: AuditService,
  ) {}

  getSymptomCatalog() {
    return CITRUS_SYMPTOM_CATALOG;
  }

  async findAll(
    user: AuthenticatedUser,
    query: { farmId?: string; zoneId?: string; treeId?: string; search?: string },
  ) {
    if (query.farmId) {
      await this.farmAccess.assertFarmAccess(user, query.farmId);
      return this.inspectionsRepo.findAll({ farmIds: null, ...query });
    }
    const farmIds = await this.farmAccess.getAuthorizedFarmIds(user);
    return this.inspectionsRepo.findAll({ farmIds, ...query });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const inspection = await this.inspectionsRepo.findById(id);
    if (!inspection) throw new NotFoundException('سجل الفحص أو الملاحظة غير موجود.');
    await this.farmAccess.assertFarmAccess(user, inspection.farmId);
    return inspection;
  }

  async create(dto: CreateInspectionDto, user: AuthenticatedUser) {
    // Only Supervisor (or Admin) records field inspections/observations
    await this.farmAccess.assertFarmAccess(user, dto.farmId, [FarmRole.SUPERVISOR]);

    const zone = await this.inspectionsRepo.findZone(dto.zoneId);
    if (!zone || zone.farmId !== dto.farmId) {
      throw new BadRequestException('المنطقة الزراعية لا تتبع المزرعة المختارة.');
    }

    if (dto.treeId) {
      const tree = await this.inspectionsRepo.findTree(dto.treeId);
      if (!tree || tree.farmId !== dto.farmId || tree.zoneId !== dto.zoneId) {
        throw new BadRequestException('الشجرة المحددة لا تتبع المزرعة أو المنطقة المختارة.');
      }
    }

    const created = await this.inspectionsRepo.create({
      farmId: dto.farmId,
      zoneId: dto.zoneId,
      treeId: dto.treeId ?? null,
      inspectorId: user.id,
      method: dto.method ?? InspectionMethod.MANUAL_OBSERVATION,
      observationText: dto.observationText.trim(),
      symptoms: dto.symptoms ?? [],
      severityEstimate: dto.severityEstimate ?? null,
      imageRef: dto.imageRef?.trim() || null,
      capturedAt: dto.capturedAt ? new Date(dto.capturedAt) : new Date(),
      status: dto.status ?? InspectionStatus.COMPLETED,
    });

    await this.audit.log({
      actorId: user.id,
      farmId: dto.farmId,
      action: 'CREATE_OBSERVATION',
      resourceType: 'Inspection',
      resourceId: created.id,
      details: {
        treeId: created.treeId,
        method: created.method,
        observationText: created.observationText.slice(0, 100),
      },
    });

    return created;
  }

  async update(id: string, dto: UpdateInspectionDto, user: AuthenticatedUser) {
    const existing = await this.inspectionsRepo.findById(id);
    if (!existing) throw new NotFoundException('سجل الفحص أو الملاحظة غير موجود.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [FarmRole.SUPERVISOR]);

    return this.inspectionsRepo.update(id, {
      ...(dto.observationText !== undefined
        ? { observationText: dto.observationText.trim() }
        : {}),
      ...(dto.symptoms !== undefined ? { symptoms: dto.symptoms } : {}),
      ...(dto.severityEstimate !== undefined
        ? { severityEstimate: dto.severityEstimate }
        : {}),
      ...(dto.imageRef !== undefined ? { imageRef: dto.imageRef?.trim() || null } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    });
  }

  async remove(id: string, user: AuthenticatedUser) {
    const existing = await this.inspectionsRepo.findById(id);
    if (!existing) throw new NotFoundException('سجل الفحص أو الملاحظة غير موجود.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [FarmRole.SUPERVISOR]);
    await this.inspectionsRepo.delete(id);
    return { deleted: true, id };
  }
}
