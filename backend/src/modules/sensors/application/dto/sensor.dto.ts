import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import {
  ReadingQualityFlag,
  SensorDeviceStatus,
  SensorDeviceType,
  WeatherRecordType,
} from '@prisma/client';

export class CreateSensorDeviceDto {
  @IsUUID()
  farmId: string;

  @IsUUID()
  zoneId: string;

  @IsString()
  @MinLength(3)
  deviceCode: string;

  @IsString()
  @MinLength(2)
  name: string;

  @IsOptional()
  @IsEnum(SensorDeviceType)
  deviceType?: SensorDeviceType;

  @IsOptional()
  @IsString()
  modelName?: string;

  @IsOptional()
  @IsString()
  protocol?: string;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(200)
  depthCm?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  batteryPct?: number;

  @IsOptional()
  @IsDateString()
  calibrationDate?: string;
}

export class UpdateSensorDeviceDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(SensorDeviceStatus)
  status?: SensorDeviceStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  batteryPct?: number;

  @IsOptional()
  @IsDateString()
  calibrationDate?: string;
}

export class CreateSensorReadingDto {
  @IsUUID()
  deviceId: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  soilMoisturePct?: number;

  @IsOptional()
  @IsNumber()
  @Min(-10)
  @Max(70)
  soilTempC?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(14)
  soilPh?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(20000)
  soilEcUsCm?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  nitrogenPpm?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  phosphorusPpm?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  potassiumPpm?: number;

  @IsOptional()
  @IsNumber()
  @Min(-10)
  @Max(65)
  airTempC?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  airHumidityPct?: number;

  @IsOptional()
  @IsEnum(ReadingQualityFlag)
  qualityFlag?: ReadingQualityFlag;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsDateString()
  measuredAt?: string;
}

export class CreateWeatherRecordDto {
  @IsUUID()
  farmId: string;

  @IsOptional()
  @IsEnum(WeatherRecordType)
  recordType?: WeatherRecordType;

  @IsOptional()
  @IsString()
  source?: string;

  @IsNumber()
  @Min(-10)
  @Max(60)
  tempC: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  humidityPct: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(200)
  windSpeedKmh?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  rainProbPct?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  rainMm?: number;

  @IsString()
  @MinLength(2)
  conditionText: string;

  @IsOptional()
  @IsDateString()
  observedAt?: string;
}
