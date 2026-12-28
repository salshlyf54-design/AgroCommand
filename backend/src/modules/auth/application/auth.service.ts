import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MembershipStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../infrastructure/audit/audit.service';
import { LoginDto } from './dto/login.dto';
import { AuthDomainRules } from '../domain/auth.rules';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.type';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
  ) {}

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        memberships: {
          where: { status: MembershipStatus.ACTIVE },
          include: { farm: { select: { id: true, name: true } } },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }

    AuthDomainRules.assertAccountActive(user.status);

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      systemRole: user.systemRole,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    await this.audit.log({
      actorId: user.id,
      action: 'LOGIN',
      resourceType: 'User',
      resourceId: user.id,
      details: { email: user.email },
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      user: this.toSafeUser(user),
    };
  }

  async getProfile(userId: string): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          where: { status: MembershipStatus.ACTIVE },
          include: { farm: { select: { id: true, name: true } } },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('الحساب غير موجود.');
    }

    AuthDomainRules.assertAccountActive(user.status);
    return this.toSafeUser(user);
  }

  private toSafeUser(user: {
    id: string;
    email: string;
    fullName: string;
    phone: string | null;
    systemRole: AuthenticatedUser['systemRole'];
    status: AuthenticatedUser['status'];
    memberships: Array<{
      farmId: string;
      role: AuthenticatedUser['memberships'][number]['role'];
      farm: { id: string; name: string };
    }>;
  }): AuthenticatedUser {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      systemRole: user.systemRole,
      status: user.status,
      memberships: user.memberships.map((m) => ({
        farmId: m.farmId,
        farmName: m.farm.name,
        role: m.role,
      })),
    };
  }
}
