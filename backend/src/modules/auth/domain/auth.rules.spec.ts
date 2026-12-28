import { UnauthorizedException } from '@nestjs/common';
import { AccountStatus } from '@prisma/client';
import { AuthDomainRules } from './auth.rules';

describe('AuthDomainRules', () => {
  it('allows ACTIVE accounts', () => {
    expect(() => AuthDomainRules.assertAccountActive(AccountStatus.ACTIVE)).not.toThrow();
  });

  it('rejects DISABLED accounts with UnauthorizedException', () => {
    expect(() => AuthDomainRules.assertAccountActive(AccountStatus.DISABLED)).toThrow(
      UnauthorizedException,
    );
  });
});
