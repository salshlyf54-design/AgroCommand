import { AccountStatus, FarmRole, MembershipStatus, SystemRole } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsEmail({}, { message: 'يرجى إدخال بريد إلكتروني صحيح.' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'كلمة المرور يجب أن لا تقل عن 6 أحرف.' })
  password: string;

  @IsString()
  @MinLength(2, { message: 'الاسم الكامل مطلوب.' })
  @MaxLength(150)
  fullName: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsEnum(SystemRole, { message: 'دور النظام غير صالح.' })
  systemRole?: SystemRole;
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsEnum(SystemRole)
  systemRole?: SystemRole;

  @IsOptional()
  @IsEnum(AccountStatus)
  status?: AccountStatus;

  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;
}

export class AssignMembershipDto {
  @IsUUID('4', { message: 'معرّف المزرعة غير صالح.' })
  farmId: string;

  @IsEnum(FarmRole, { message: 'الدور في المزرعة يجب أن يكون OWNER أو SUPERVISOR.' })
  role: FarmRole;

  @IsOptional()
  @IsEnum(MembershipStatus)
  status?: MembershipStatus;
}
