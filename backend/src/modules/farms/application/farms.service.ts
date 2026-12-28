import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { FarmRole, SystemRole } from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { CreateFarmDto, UpdateFarmDto } from './dto/farm.dto';
import { FarmsRepository } from '../infrastructure/farms.repository';

@Injectable()
export class FarmsService {
  constructor(
    private readonly farmsRepo: FarmsRepository,
    private readonly farmAccess: FarmAccessService,
    private readonly audit: AuditService,
  ) {}

  async findAll(user: AuthenticatedUser, search?: string) {
    const farmIds = await this.farmAccess.getAuthorizedFarmIds(user);
    const farms = await this.farmsRepo.findAll(farmIds, search);
    return farms.map((f) => {
      const totalTrees = f._count.trees;
      const inspectedTrees = f.inspections.length;
      const coveragePercent =
        totalTrees > 0 ? Math.round((inspectedTrees / totalTrees) * 1000) / 10 : 0;
      return {
        id: f.id,
        name: f.name,
        location: f.location,
        areaHectares: f.areaHectares ? Number(f.areaHectares) : null,
        irrigationSystem: f.irrigationSystem,
        notes: f.notes,
        ownerId: f.ownerId,
        owner: f.owner,
        zonesCount: f._count.zones,
        treesCount: totalTrees,
        inspectedTreesCount: inspectedTrees,
        coveragePercent,
        openCasesCount: f.cases.length,
        totalCasesCount: f._count.cases,
        inspectionsCount: f._count.inspections,
        createdAt: f.createdAt,
        updatedAt: f.updatedAt,
      };
    });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const farm = await this.farmsRepo.findById(id);
    if (!farm) {
      throw new NotFoundException('المزرعة المطلوبة غير موجودة.');
    }
    await this.farmAccess.assertFarmAccess(user, id);
    return farm;
  }

  async create(dto: CreateFarmDto, user: AuthenticatedUser) {
    const isOwnerAnywhere = user.memberships.some((m) => m.role === FarmRole.OWNER);
    if (user.systemRole !== SystemRole.ADMIN && !isOwnerAnywhere) {
      throw new ForbiddenException('إنشاء مزرعة جديدة مسموح لمدير النظام أو مالك المزرعة فقط.');
    }

    const ownerId =
      user.systemRole === SystemRole.ADMIN && dto.ownerId ? dto.ownerId : user.id;

    const farm = await this.farmsRepo.createWithOwnerMembership({
      name: dto.name.trim(),
      location: dto.location.trim(),
      areaHectares: dto.areaHectares,
      irrigationSystem: dto.irrigationSystem?.trim(),
      notes: dto.notes?.trim(),
      ownerId,
    });

    await this.audit.log({
      actorId: user.id,
      farmId: farm.id,
      action: 'CREATE_FARM',
      resourceType: 'Farm',
      resourceId: farm.id,
      details: { name: farm.name },
    });

    return farm;
  }

  async update(id: string, dto: UpdateFarmDto, user: AuthenticatedUser) {
    const existing = await this.farmsRepo.findById(id);
    if (!existing) {
      throw new NotFoundException('المزرعة المطلوبة غير موجودة.');
    }
    await this.farmAccess.assertFarmAccess(user, id, [FarmRole.OWNER]);

    const updated = await this.farmsRepo.update(id, {
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.location !== undefined ? { location: dto.location.trim() } : {}),
      ...(dto.areaHectares !== undefined ? { areaHectares: dto.areaHectares } : {}),
      ...(dto.irrigationSystem !== undefined
        ? { irrigationSystem: dto.irrigationSystem.trim() }
        : {}),
      ...(dto.notes !== undefined ? { notes: dto.notes.trim() } : {}),
    });

    await this.audit.log({
      actorId: user.id,
      farmId: id,
      action: 'UPDATE_FARM',
      resourceType: 'Farm',
      resourceId: id,
    });

    return updated;
  }

  async remove(id: string, user: AuthenticatedUser) {
    const existing = await this.farmsRepo.findById(id);
    if (!existing) {
      throw new NotFoundException('المزرعة المطلوبة غير موجودة.');
    }
    await this.farmAccess.assertFarmAccess(user, id, [FarmRole.OWNER]);
    await this.farmsRepo.delete(id);

    await this.audit.log({
      actorId: user.id,
      action: 'DELETE_FARM',
      resourceType: 'Farm',
      resourceId: id,
      details: { name: existing.name },
    });

    return { deleted: true, id };
  }
}
