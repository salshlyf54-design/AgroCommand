import { Injectable, NotFoundException } from '@nestjs/common';
import { FarmRole } from '@prisma/client';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { CreateZoneDto, UpdateZoneDto } from './dto/zone.dto';
import { ZonesRepository } from '../infrastructure/zones.repository';

@Injectable()
export class ZonesService {
  constructor(
    private readonly zonesRepo: ZonesRepository,
    private readonly farmAccess: FarmAccessService,
    private readonly audit: AuditService,
  ) {}

  async findAll(user: AuthenticatedUser, farmId?: string, search?: string) {
    if (farmId) {
      await this.farmAccess.assertFarmAccess(user, farmId);
      return this.zonesRepo.findAll(null, farmId, search);
    }
    const farmIds = await this.farmAccess.getAuthorizedFarmIds(user);
    return this.zonesRepo.findAll(farmIds, undefined, search);
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const zone = await this.zonesRepo.findById(id);
    if (!zone) throw new NotFoundException('المنطقة الزراعية غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, zone.farmId);
    return zone;
  }

  async create(dto: CreateZoneDto, user: AuthenticatedUser) {
    await this.farmAccess.assertFarmAccess(user, dto.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);
    const zone = await this.zonesRepo.create({
      farmId: dto.farmId,
      code: dto.code.trim().toUpperCase(),
      name: dto.name.trim(),
      areaSqm: dto.areaSqm,
      soilType: dto.soilType?.trim(),
    });

    await this.audit.log({
      actorId: user.id,
      farmId: dto.farmId,
      action: 'CREATE_ZONE',
      resourceType: 'AgriculturalZone',
      resourceId: zone.id,
      details: { code: zone.code },
    });
    return zone;
  }

  async update(id: string, dto: UpdateZoneDto, user: AuthenticatedUser) {
    const existing = await this.zonesRepo.findById(id);
    if (!existing) throw new NotFoundException('المنطقة الزراعية غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [
      FarmRole.OWNER,
      FarmRole.SUPERVISOR,
    ]);

    return this.zonesRepo.update(id, {
      ...(dto.code !== undefined ? { code: dto.code.trim().toUpperCase() } : {}),
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.areaSqm !== undefined ? { areaSqm: dto.areaSqm } : {}),
      ...(dto.soilType !== undefined ? { soilType: dto.soilType.trim() } : {}),
    });
  }

  async remove(id: string, user: AuthenticatedUser) {
    const existing = await this.zonesRepo.findById(id);
    if (!existing) throw new NotFoundException('المنطقة الزراعية غير موجودة.');
    await this.farmAccess.assertFarmAccess(user, existing.farmId, [FarmRole.OWNER]);
    await this.zonesRepo.delete(id);
    return { deleted: true, id };
  }
}
