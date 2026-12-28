import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AccountStatus, MembershipStatus, SystemRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { FarmAccessService } from '../../../common/guards/farm-access.service';
import { AssignMembershipDto, CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { UsersRepository } from '../infrastructure/users.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepo: UsersRepository,
    private readonly audit: AuditService,
    private readonly farmAccess: FarmAccessService,
  ) {}

  findAll(search?: string, status?: AccountStatus) {
    return this.usersRepo.findAll(search, status);
  }

  async findOne(id: string) {
    const user = await this.usersRepo.findById(id);
    if (!user) {
      throw new NotFoundException('المستخدم المطلوب غير موجود.');
    }
    return user;
  }

  async create(dto: CreateUserDto, actor: AuthenticatedUser) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.usersRepo.findByEmail(email);
    if (existing) {
      throw new ConflictException('البريد الإلكتروني مستخدم مسبقًا.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const created = await this.usersRepo.create({
      email,
      passwordHash,
      fullName: dto.fullName.trim(),
      phone: dto.phone?.trim(),
      systemRole: dto.systemRole ?? SystemRole.USER,
    });

    await this.audit.log({
      actorId: actor.id,
      action: 'CREATE_USER',
      resourceType: 'User',
      resourceId: created.id,
      details: { email: created.email, systemRole: created.systemRole },
    });

    return created;
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthenticatedUser) {
    const existing = await this.usersRepo.findById(id);
    if (!existing) {
      throw new NotFoundException('المستخدم المطلوب غير موجود.');
    }
    if (id === actor.id && dto.status === AccountStatus.DISABLED) {
      throw new BadRequestException('لا يمكن لمدير النظام تعطيل حسابه النشط بنفسه.');
    }

    const updateData: Record<string, unknown> = {};
    if (dto.fullName !== undefined) updateData.fullName = dto.fullName.trim();
    if (dto.phone !== undefined) updateData.phone = dto.phone.trim();
    if (dto.systemRole !== undefined) updateData.systemRole = dto.systemRole;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.password) {
      updateData.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    const updated = await this.usersRepo.update(id, updateData);

    await this.audit.log({
      actorId: actor.id,
      action: 'UPDATE_USER',
      resourceType: 'User',
      resourceId: id,
      details: { status: updated.status, systemRole: updated.systemRole },
    });

    return updated;
  }

  async toggleStatus(id: string, status: AccountStatus, actor: AuthenticatedUser) {
    return this.update(id, { status }, actor);
  }

  async assignMembership(
    userId: string,
    dto: AssignMembershipDto,
    actor: AuthenticatedUser,
  ) {
    await this.findOne(userId);
    const membership = await this.usersRepo.upsertMembership(
      userId,
      dto.farmId,
      dto.role,
      dto.status ?? MembershipStatus.ACTIVE,
    );

    await this.audit.log({
      actorId: actor.id,
      farmId: dto.farmId,
      action: 'ASSIGN_MEMBERSHIP',
      resourceType: 'FarmMembership',
      resourceId: membership.id,
      details: { userId, role: membership.role, status: membership.status },
    });

    return membership;
  }

  async listFarmMembers(farmId: string, actor: AuthenticatedUser) {
    await this.farmAccess.assertFarmAccess(actor, farmId);
    return this.usersRepo.listFarmAssignees(farmId);
  }
}
