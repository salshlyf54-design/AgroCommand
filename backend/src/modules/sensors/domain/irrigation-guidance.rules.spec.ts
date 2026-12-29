import { ReadingQualityFlag } from '@prisma/client';
import {
  computeZoneIrrigationGuidance,
  evaluateReadingQuality,
} from './irrigation-guidance.rules';

describe('FAO 56 Soil & Irrigation Guidance Domain Rules (FR-17, FR-33, FR-41)', () => {
  it('flags physically implausible readings as OUTLIER', () => {
    expect(evaluateReadingQuality({ soilMoisturePct: 99, soilPh: 6.5 })).toBe(
      ReadingQualityFlag.OUTLIER,
    );
    expect(evaluateReadingQuality({ soilMoisturePct: 55, soilPh: 6.5 })).toBe(
      ReadingQualityFlag.VALID,
    );
  });

  it('recommends irrigation when soil moisture drops below 45% without heavy rain', () => {
    const res = computeZoneIrrigationGuidance({
      zoneId: 'z1',
      zoneCode: 'SQ-07',
      zoneName: 'SQ-07',
      farmId: 'f1',
      latestReading: {
        soilMoisturePct: 37,
        soilPh: 6.8,
        soilTempC: 26,
        soilEcUsCm: 1400,
        qualityFlag: ReadingQualityFlag.VALID,
        measuredAt: new Date(),
      },
      expectedRainMm: 0,
      expectedRainProbPct: 10,
    });
    expect(res.status).toBe('IRRIGATE_RECOMMENDED');
    expect(res.needsVerificationTask).toBe(true);
  });

  it('requests verification when reading is stale (>36h) or outlier', () => {
    const oldDate = new Date(Date.now() - 48 * 3600 * 1000);
    const res = computeZoneIrrigationGuidance({
      zoneId: 'z2',
      zoneCode: 'SQ-01',
      zoneName: 'SQ-01',
      farmId: 'f1',
      latestReading: {
        soilMoisturePct: 55,
        soilPh: 6.5,
        soilTempC: 24,
        soilEcUsCm: 1100,
        qualityFlag: ReadingQualityFlag.VALID,
        measuredAt: oldDate,
      },
      expectedRainMm: 0,
      expectedRainProbPct: 0,
    });
    expect(res.status).toBe('CHECK_REQUIRED');
    expect(res.qualityFlag).toBe(ReadingQualityFlag.STALE);
  });
});
