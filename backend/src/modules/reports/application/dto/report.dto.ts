import { IsDateString, IsEmail, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateReportDto {
  @IsUUID('4', { message: 'معرّف المزرعة غير صالح.' })
  farmId: string;

  @IsOptional()
  @IsUUID('4')
  caseId?: string;

  @IsString()
  @MinLength(3, { message: 'عنوان التقرير مطلوب.' })
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsDateString()
  periodStart?: string;

  @IsOptional()
  @IsDateString()
  periodEnd?: string;
}

export class SendTestEmailDto {
  @IsOptional()
  @IsUUID('4')
  farmId?: string;

  @IsOptional()
  @IsEmail({}, { message: 'البريد الإلكتروني غير صالح.' })
  recipientEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  subject?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bodyText?: string;
}
