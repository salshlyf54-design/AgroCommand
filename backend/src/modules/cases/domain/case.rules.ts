import { BadRequestException } from '@nestjs/common';
import { CaseFollowUpStatus } from '@prisma/client';

export class CaseDomainRules {
  static assertCanClose(currentStatus: CaseFollowUpStatus) {
    if (currentStatus === CaseFollowUpStatus.CLOSED) {
      throw new BadRequestException('الحالة مغلقة بالفعل.');
    }
  }

  static assertCanReopen(currentStatus: CaseFollowUpStatus) {
    if (currentStatus !== CaseFollowUpStatus.CLOSED) {
      throw new BadRequestException('لا يمكن إعادة فتح حالة ما زالت مفتوحة.');
    }
  }
}
