import { OperationType, TaskStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateTaskDto {
  @IsUUID('4', { message: 'معرّف الحالة الزراعية غير صالح.' })
  caseId: string;

  @IsOptional()
  @IsUUID('4', { message: 'معرّف المسؤول المكلّف غير صالح.' })
  assigneeId?: string;

  @IsString()
  @MinLength(3, { message: 'عنوان مهمة المتابعة مطلوب.' })
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  instructions?: string;

  @IsDateString({}, { message: 'يرجى تحديد تاريخ استحقاق صحيح للمهمة.' })
  dueDate: string;
}

export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  instructions?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsEnum(TaskStatus, { message: 'حالة المهمة يجب أن تكون PENDING أو IN_PROGRESS أو DONE.' })
  status?: TaskStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  completionNotes?: string;
}

export class CreateFarmOperationDto {
  @IsUUID('4')
  farmId: string;

  @IsUUID('4')
  zoneId: string;

  @IsOptional()
  @IsUUID('4')
  treeId?: string;

  @IsOptional()
  @IsUUID('4')
  caseId?: string;

  @IsEnum(OperationType, { message: 'نوع العملية الزراعية غير صالح.' })
  operationType: OperationType;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  quantity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  unit?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
