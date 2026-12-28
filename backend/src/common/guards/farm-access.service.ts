import {
  ForbiddenException,
  Global,
  Injectable,
  Module,
} from '@nestjs/common';
import { FarmRole, MembershipStatus, SystemRole } from '@prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { AuthenticatedUser } from '../types/authenticated-user.type';

@Injectable()
export class FarmAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async getAuthorizedFarmIds(user: AuthenticatedUser): Promise<string[] | null> {
    if (user.systemRole === SystemRole.ADMIN) {
      return null; // null means unrestricted across all farms
    }
    const memberships = await this.prisma.farmMembership.findMany({
      where: {
        userId: user.id,
        status: MembershipStatus.ACTIVE,
      },
      select: { farmId: true },
    });
    return memberships.map((m) => m.farmId);
  }

  async assertFarmAccess(
    user: AuthenticatedUser,
    farmId: string,
    allowedRoles?: FarmRole[],
  ): Promise<FarmRole | 'ADMIN'> {
    if (user.systemRole === SystemRole.ADMIN) {
      return 'ADMIN';
    }
    const membership = await this.prisma.farmMembership.findFirst({
      where: {
        userId: user.id,
        farmId,
        status: MembershipStatus.ACTIVE,
      },
    });
    if (!membership) {
      throw new ForbiddenException(
        'غير مصرح لك بالوصول إلى بيانات هذه المزرعة (عزل بيانات المزارع).',
      );
    }
    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
      throw new ForbiddenException(
        'دورك الحالي في هذه المزرعة لا يسمح بتنفيذ هذه العملية.',
      );
    }
    return membership.role;
  }
}

@Global()
@Module({
  providers: [FarmAccessService],
  exports: [FarmAccessService],
})
export class FarmAccessModule {}
