import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FarmRole, HealthStatus } from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { CreateTreeDto, UpdateTreeDto } from './dto/tree.dto';
import { TreesRepository } from '../infrastructure/trees.repository';

@Injectable()
export class TreesService {
  constructor(
    private readonly treesRepo: TreesRepository,
    private readonly farmAccess: FarmAccessService,
    private readonly audit: AuditService,
  ) {}

  async findAll(
    user: AuthenticatedUser,
    query: {
      farmId?: string;
      zoneId?: string;
      healthStatus?: HealthStatus;
      search?: string;
    },
  ) {
    if (query.farmId) {
      await this.farmAccess.assertFarmAccess(user, query.farmId);
      return this.treesRepo.findAll({ farmIds: null, ...query });
    }
    const farmIds = await this.farmAccess.getAuthorizedFarmIds(user);
    return this.treesRepo.findAll({ farmIds, ...query });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const tree = await this.treesRepo.findById(id);
    if (!tree) throw new NotFoundException('شجرة الليمون المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, tree.farmId);
    return tree;
  }

  async create(dto: CreateTreeDto, user: AuthenticatedUser) {
    await this.farmAccess.assertFarmAccess(user, dto.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);
    const zone = await this.treesRepo.findZoneById(dto.zoneId);
    if (!zone || zone.farmId !== dto.farmId) {
      throw new BadRequestException('المنطقة الزراعية المحددة لا تتبع المزرعة المختارة.');
    }

    const code = dto.treeCode.trim().toUpperCase();
    const qr =
      dto.qrCode?.trim() ||
      `AGRO-QR-${code}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const created = await this.treesRepo.create({
      farmId: dto.farmId,
      zoneId: dto.zoneId,
      treeCode: code,
      qrCode: qr,
      rowLabel: dto.rowLabel?.trim(),
      positionInRow: dto.positionInRow?.trim(),
      variety: dto.variety?.trim() || 'ليمون بلدي',
      ageYears: dto.ageYears,
      growthStage: dto.growthStage?.trim(),
      healthStatus: dto.healthStatus ?? HealthStatus.HEALTHY,
    });

    await this.audit.log({
      actorId: user.id,
      farmId: dto.farmId,
      action: 'CREATE_TREE',
      resourceType: 'Tree',
      resourceId: created.id,
      details: { treeCode: created.treeCode, qrCode: created.qrCode },
    });

    return created;
  }

  async update(id: string, dto: UpdateTreeDto, user: AuthenticatedUser) {
    const existing = await this.treesRepo.findById(id);
    if (!existing) throw new NotFoundException('شجرة الليمون المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    if (dto.zoneId) {
      const zone = await this.treesRepo.findZoneById(dto.zoneId);
      if (!zone || zone.farmId !== existing.farmId) {
        throw new BadRequestException('المنطقة الزراعية المحددة لا تتبع نفس المزرعة.');
      }
    }

    return this.treesRepo.update(id, {
      ...(dto.zoneId ? { zone: { connect: { id: dto.zoneId } } } : {}),
      ...(dto.rowLabel !== undefined ? { rowLabel: dto.rowLabel.trim() } : {}),
      ...(dto.positionInRow !== undefined ? { positionInRow: dto.positionInRow.trim() } : {}),
      ...(dto.variety !== undefined ? { variety: dto.variety.trim() } : {}),
      ...(dto.ageYears !== undefined ? { ageYears: dto.ageYears } : {}),
      ...(dto.growthStage !== undefined ? { growthStage: dto.growthStage.trim() } : {}),
      ...(dto.healthStatus !== undefined ? { healthStatus: dto.healthStatus } : {}),
    });
  }

  async remove(id: string, user: AuthenticatedUser) {
    const existing = await this.treesRepo.findById(id);
    if (!existing) throw new NotFoundException('شجرة الليمون المطلوبة غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);
    await this.treesRepo.delete(id);
    return { deleted: true, id };
  }
}
