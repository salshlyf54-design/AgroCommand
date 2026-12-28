import { AccountStatus } from '@prisma/client';
import { UnauthorizedException } from '@nestjs/common';

export class AuthDomainRules {
  static assertAccountActive(status: AccountStatus): void {
    if (status !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException(
        'تم تعطيل هذا الحساب ولا يمكن تسجيل الدخول به.',
      );
    }
  }
}
