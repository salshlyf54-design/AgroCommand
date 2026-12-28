import { AccountStatus, FarmRole, SystemRole } from '@prisma/client';

export interface UserFarmMembershipSummary {
  farmId: string;
  farmName: string;
  role: FarmRole;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  systemRole: SystemRole;
  status: AccountStatus;
  memberships: UserFarmMembershipSummary[];
}
