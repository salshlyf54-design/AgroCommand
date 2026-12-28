import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min, MinLength } from 'class-validator';

export class CreateZoneDto {
  @IsUUID('4', { message: 'معرّف المزرعة غير صالح.' })
  farmId: string;

  @IsString()
  @MinLength(2, { message: 'رمز المنطقة مطلوب (مثل SQ-07).' })
  @MaxLength(50)
  code: string;

  @IsString()
  @MinLength(2, { message: 'اسم المنطقة الزراعية مطلوب.' })
  @MaxLength(120)
  name: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1, { message: 'المساحة بالمتر المربع يجب أن تكون موجبة.' })
  areaSqm?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  soilType?: string;
}

export class UpdateZoneDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  code?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  areaSqm?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  soilType?: string;
}
