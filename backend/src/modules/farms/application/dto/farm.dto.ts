import { IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateFarmDto {
  @IsString()
  @MinLength(2, { message: 'اسم المزرعة مطلوب ولا يقل عن حرفين.' })
  @MaxLength(150)
  name: string;

  @IsString()
  @MinLength(2, { message: 'موقع المزرعة مطلوب.' })
  @MaxLength(255)
  location: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'المساحة بالهكتار يجب أن تكون رقمًا.' })
  @Min(0.01, { message: 'المساحة يجب أن تكون أكبر من صفر.' })
  areaHectares?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  irrigationSystem?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsUUID('4', { message: 'معرّف المالك غير صالح.' })
  ownerId?: string;
}

export class UpdateFarmDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  location?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  areaHectares?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  irrigationSystem?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
