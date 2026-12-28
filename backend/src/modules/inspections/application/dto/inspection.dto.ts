import { InspectionMethod, InspectionStatus, PriorityLevel } from '@prisma/client';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateInspectionDto {
  @IsUUID('4', { message: 'معرّف المزرعة غير صالح.' })
  farmId: string;

  @IsUUID('4', { message: 'معرّف المنطقة الزراعية غير صالح.' })
  zoneId: string;

  @IsOptional()
  @IsUUID('4', { message: 'معرّف الشجرة غير صالح.' })
  treeId?: string;

  @IsOptional()
  @IsEnum(InspectionMethod, { message: 'طريقة الفحص غير صالحة.' })
  method?: InspectionMethod;

  @IsString({ message: 'نص الملاحظة الميدانية مطلوب.' })
  @MinLength(3, { message: 'يرجى كتابة ملاحظة ميدانية واضحة (3 أحرف على الأقل).' })
  @MaxLength(2000)
  observationText: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  symptoms?: string[];

  @IsOptional()
  @IsEnum(PriorityLevel)
  severityEstimate?: PriorityLevel;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  imageRef?: string;

  @IsOptional()
  @IsDateString({}, { message: 'صيغة تاريخ الملاحظة غير صالحة.' })
  capturedAt?: string;

  @IsOptional()
  @IsEnum(InspectionStatus)
  status?: InspectionStatus;
}

export class UpdateInspectionDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  observationText?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  symptoms?: string[];

  @IsOptional()
  @IsEnum(PriorityLevel)
  severityEstimate?: PriorityLevel;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  imageRef?: string;

  @IsOptional()
  @IsEnum(InspectionStatus)
  status?: InspectionStatus;
}
