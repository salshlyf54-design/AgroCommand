export interface PreflightEvaluation {
  passed: boolean;
  failures: string[];
}

/**
 * Validates safety prerequisites before launching a drone aerial survey (FR-07).
 */
export function evaluateDronePreflight(input: {
  batteryStartPct: number;
  gpsSatellites: number;
  windOk: boolean;
  altitudeMeters: number;
}): PreflightEvaluation {
  const failures: string[] = [];

  if (input.batteryStartPct < 40) {
    failures.push(`شحن البطارية منخفض (${input.batteryStartPct}% — الحد الآمن 40% على الأقل).`);
  }
  if (input.gpsSatellites < 8) {
    failures.push(`إشارة GPS ضعيفة (${input.gpsSatellites} أقمار — يلزم 8 أقمار على الأقل).`);
  }
  if (!input.windOk) {
    failures.push('سرعة الرياح غير آمنة للطيران المسحي حاليًا.');
  }
  if (input.altitudeMeters < 10 || input.altitudeMeters > 120) {
    failures.push('ارتفاع الطيران خارج النطاق المصرح به (10 إلى 120 مترًا).');
  }

  return {
    passed: failures.length === 0,
    failures,
  };
}
