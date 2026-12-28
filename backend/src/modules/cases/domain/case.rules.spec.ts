import { BadRequestException } from '@nestjs/common';
import { CaseFollowUpStatus } from '@prisma/client';
import { CaseDomainRules } from './case.rules';

describe('CaseDomainRules', () => {
  it('allows closing an OPEN or ASSIGNED case', () => {
    expect(() => CaseDomainRules.assertCanClose(CaseFollowUpStatus.OPEN)).not.toThrow();
    expect(() => CaseDomainRules.assertCanClose(CaseFollowUpStatus.ASSIGNED)).not.toThrow();
  });

  it('prevents closing an already CLOSED case', () => {
    expect(() => CaseDomainRules.assertCanClose(CaseFollowUpStatus.CLOSED)).toThrow(
      BadRequestException,
    );
  });

  it('allows reopening only a CLOSED case', () => {
    expect(() => CaseDomainRules.assertCanReopen(CaseFollowUpStatus.CLOSED)).not.toThrow();
    expect(() => CaseDomainRules.assertCanReopen(CaseFollowUpStatus.OPEN)).toThrow(
      BadRequestException,
    );
  });
});
