import {
  CaseFollowUpStatus,
  CaseSourceType,
  FollowUpOutcome,
  HealthStatus,
  PriorityLevel,
  ReviewStatus,
} from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateCaseDto {
  @IsUUID('4', { message: 'معرّف المزرعة غير صالح.' })
  farmId: string;

  @IsUUID('4', { message: 'معرّف المنطقة الزراعية غير صالح.' })
  zoneId: string;

  @IsOptional()
  @IsUUID('4', { message: 'معرّف الشجرة غير صالح.' })
  treeId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'معرّف الملاحظة/الفحص غير صالح.' })
  inspectionId?: string;

  @IsString()
  @MinLength(3, { message: 'عنوان الحالة الزراعية مطلوب ولا يقل عن 3 أحرف.' })
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsEnum(CaseSourceType)
  sourceType?: CaseSourceType;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  diagnosisRef?: string;

  @IsOptional()
  @IsEnum(HealthStatus)
  healthStatus?: HealthStatus;

  @IsOptional()
  @IsEnum(PriorityLevel)
  priority?: PriorityLevel;
}

export class UpdateCaseDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsEnum(HealthStatus)
  healthStatus?: HealthStatus;

  @IsOptional()
  @IsEnum(PriorityLevel)
  priority?: PriorityLevel;

  @IsOptional()
  @IsEnum(CaseFollowUpStatus)
  followUpStatus?: CaseFollowUpStatus;
}

export class CloseCaseDto {
  @IsString()
  @MinLength(3, { message: 'يجب ذكر سبب واضح لإغلاق الحالة.' })
  @MaxLength(1000)
  closeReason: string;

  @IsOptional()
  @IsEnum(HealthStatus)
  finalHealthStatus?: HealthStatus;
}

export class ReopenCaseDto {
  @IsString()
  @MinLength(3, { message: 'يجب ذكر سبب واضح لإعادة فتح الحالة.' })
  @MaxLength(1000)
  reason: string;
}

export class CreateRecommendationDto {
  @IsString()
  @MinLength(5, { message: 'نص التوصية الإجرائية مطلوب.' })
  @MaxLength(2000)
  actionText: string;

  @IsString()
  @MinLength(3, { message: 'سبب التوصية مطلوب.' })
  @MaxLength(1000)
  reason: string;

  @IsString()
  @MinLength(2, { message: 'المصدر العلمي أو الإرشادي مطلوب.' })
  @MaxLength(255)
  scientificSource: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  applicationConditions?: string;

  @IsOptional()
  @IsEnum(PriorityLevel)
  priority?: PriorityLevel;
}

export class ReviewRecommendationDto {
  @IsEnum(ReviewStatus, { message: 'حالة المراجعة يجب أن تكون APPROVED أو REJECTED أو PENDING.' })
  reviewStatus: ReviewStatus;
}

export class CreateFollowUpDto {
  @IsOptional()
  @IsUUID('4')
  beforeInspectionId?: string;

  @IsOptional()
  @IsUUID('4')
  afterInspectionId?: string;

  @IsString()
  @MinLength(3, { message: 'ملاحظات مقارنة المتابعة مطلوبة.' })
  @MaxLength(2000)
  comparisonNotes: string;

  @IsEnum(FollowUpOutcome, { message: 'نتيجة المتابعة غير صالحة.' })
  outcome: FollowUpOutcome;
}
