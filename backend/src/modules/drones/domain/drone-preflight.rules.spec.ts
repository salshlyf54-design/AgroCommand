import { evaluateDronePreflight } from './drone-preflight.rules';

describe('Drone Preflight Safety Rules (FR-07)', () => {
  it('passes preflight when battery, GPS, wind, and altitude are safe', () => {
    const res = evaluateDronePreflight({
      batteryStartPct: 90,
      gpsSatellites: 14,
      windOk: true,
      altitudeMeters: 25,
    });
    expect(res.passed).toBe(true);
    expect(res.failures).toHaveLength(0);
  });

  it('blocks flight when battery is too low or wind is unsafe', () => {
    const res = evaluateDronePreflight({
      batteryStartPct: 25,
      gpsSatellites: 6,
      windOk: false,
      altitudeMeters: 25,
    });
    expect(res.passed).toBe(false);
    expect(res.failures.length).toBe(3);
  });
});
