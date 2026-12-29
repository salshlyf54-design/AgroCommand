import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  FarmRole,
  ImageQualityStatus,
  ImageSourceType,
  InspectionMethod,
  InspectionStatus,
} from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { CreateInspectionDto, UpdateInspectionDto } from './dto/inspection.dto';
import { InspectionsRepository } from '../infrastructure/inspections.repository';
import { CITRUS_SYMPTOM_CATALOG } from '../domain/symptom-catalog';

export interface UploadedImageFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class InspectionsService {
  constructor(
    private readonly inspectionsRepo: InspectionsRepository,
    private readonly prisma: PrismaService,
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

  /**
   * Real field/drone image upload with mime/size validation and quality check (M06 / FR-10, 11, 12).
   */
  async attachImage(
    inspectionId: string,
    file: UploadedImageFile | undefined,
    meta: { source?: ImageSourceType; qualityNotes?: string; missionId?: string },
    user: AuthenticatedUser,
  ) {
    if (!file || !file.buffer) {
      throw new BadRequestException('يرجى إرفاق ملف صورة صالح (JPG / PNG / WEBP).');
    }

    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(file.mimetype.toLowerCase())) {
      throw new BadRequestException('نوع الملف غير مدعوم؛ يُسمح فقط بصور JPG أو PNG أو WEBP.');
    }

    const maxBytes = 8 * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new BadRequestException('حجم الصورة يتجاوز الحد المسموح (8 ميجابايت).');
    }

    const inspection = await this.inspectionsRepo.findById(inspectionId);
    if (!inspection) throw new NotFoundException('سجل الفحص غير موجود.');

    await this.farmAccess.assertFarmAccess(user, inspection.farmId, [
      FarmRole.SUPERVISOR,
      FarmRole.OWNER,
    ]);

    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    };
    const ext = extMap[file.mimetype.toLowerCase()] || '.jpg';
    const filename = `${randomUUID()}${ext}`;
    const uploadsDir = path.join(process.cwd(), 'uploads', 'inspections');
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, filename), file.buffer);

    const fileUrl = `/uploads/inspections/${filename}`;
    // Basic automatic image quality heuristic: flag tiny low-res files (< 8 KB) as NEEDS_RETAKE (FR-11)
    const qualityStatus =
      file.size < 8192 ? ImageQualityStatus.NEEDS_RETAKE : ImageQualityStatus.APPROVED;
    const qualityNotes =
      meta.qualityNotes?.trim() ||
      (qualityStatus === ImageQualityStatus.NEEDS_RETAKE
        ? 'حجم ودقة الصورة منخفضان جدًا؛ يُنصح بإعادة التصوير بوضوح أعلى.'
        : 'تم التحقق من سلامة الصيغة وحجم الصورة (مناسبة للمراجعة الميدانية).');

    const created = await this.prisma.inspectionImage.create({
      data: {
        farmId: inspection.farmId,
        inspectionId: inspection.id,
        missionId: meta.missionId || null,
        treeId: inspection.treeId,
        uploadedById: user.id,
        fileUrl,
        originalName: file.originalname.slice(0, 240),
        mimeType: file.mimetype,
        sizeBytes: file.size,
        source: meta.source || ImageSourceType.UPLOAD,
        qualityStatus,
        qualityNotes,
      },
    });

    if (!inspection.imageRef) {
      await this.prisma.inspection.update({
        where: { id: inspection.id },
        data: { imageRef: fileUrl },
      });
    }

    await this.audit.log({
      farmId: inspection.farmId,
      actorId: user.id,
      action: 'UPLOAD_INSPECTION_IMAGE',
      resourceType: 'InspectionImage',
      resourceId: created.id,
      details: { inspectionId, qualityStatus, sizeBytes: file.size },
    });

    return created;
  }

  async updateImageQuality(
    imageId: string,
    qualityStatus: ImageQualityStatus,
    qualityNotes: string | undefined,
    user: AuthenticatedUser,
  ) {
    const existing = await this.prisma.inspectionImage.findUnique({ where: { id: imageId } });
    if (!existing) throw new NotFoundException('صورة الفحص غير موجودة.');

    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.SUPERVISOR,
      FarmRole.OWNER,
      FarmRole.REVIEWER,
    ]);

    const updated = await this.prisma.inspectionImage.update({
      where: { id: imageId },
      data: {
        qualityStatus,
        ...(qualityNotes !== undefined ? { qualityNotes: qualityNotes.trim() } : {}),
      },
    });

    await this.audit.log({
      farmId: existing.farmId,
      actorId: user.id,
      action: 'REVIEW_IMAGE_QUALITY',
      resourceType: 'InspectionImage',
      resourceId: imageId,
      details: { qualityStatus },
    });

    return updated;
  }
}
