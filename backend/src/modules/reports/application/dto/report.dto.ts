import { IsDateString, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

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
