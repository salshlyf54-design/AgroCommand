import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    actorId: string;
    farmId?: string | null;
    action: string;
    resourceType: string;
    resourceId: string;
    details?: Prisma.InputJsonValue;
  }) {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: params.actorId,
          farmId: params.farmId ?? null,
          action: params.action,
          resourceType: params.resourceType,
          resourceId: params.resourceId,
          details: params.details,
        },
      });
    } catch {
      // Never block primary business operation if audit insertion fails
    }
  }
}
