import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class CreateDroneMissionDto {
  @IsUUID()
  farmId: string;

  @IsUUID()
  zoneId: string;

  @IsString()
  @MinLength(3)
  missionTitle: string;

  @IsOptional()
  @IsString()
  droneModel?: string;

  @IsOptional()
  @IsString()
  objective?: string;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(120)
  altitudeMeters?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  batteryStartPct?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(30)
  gpsSatellites?: number;

  @IsOptional()
  @IsBoolean()
  windOk?: boolean;

  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class PreflightCheckDto {
  @IsInt()
  @Min(0)
  @Max(100)
  batteryStartPct: number;

  @IsInt()
  @Min(0)
  @Max(30)
  gpsSatellites: number;

  @IsBoolean()
  windOk: boolean;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(120)
  altitudeMeters?: number;
}

export class CompleteDroneMissionDto {
  @IsInt()
  @Min(0)
  @Max(500)
  capturedImagesCount: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  createAerialInspection?: boolean;

  @IsOptional()
  @IsString()
  observationSummary?: string;
}

export class AbortDroneMissionDto {
  @IsString()
  @MinLength(3)
  reason: string;
}
