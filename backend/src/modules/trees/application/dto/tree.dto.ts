import { HealthStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateTreeDto {
  @IsUUID('4', { message: 'معرّف المزرعة غير صالح.' })
  farmId: string;

  @IsUUID('4', { message: 'معرّف المنطقة الزراعية غير صالح.' })
  zoneId: string;

  @IsString()
  @MinLength(2, { message: 'رمز الشجرة مطلوب (مثل TREE-028).' })
  @MaxLength(64)
  treeCode: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  qrCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  rowLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  positionInRow?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  variety?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  ageYears?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  growthStage?: string;

  @IsOptional()
  @IsEnum(HealthStatus)
  healthStatus?: HealthStatus;
}

export class UpdateTreeDto {
  @IsOptional()
  @IsUUID('4')
  zoneId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  rowLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  positionInRow?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  variety?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  ageYears?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  growthStage?: string;

  @IsOptional()
  @IsEnum(HealthStatus)
  healthStatus?: HealthStatus;
}
