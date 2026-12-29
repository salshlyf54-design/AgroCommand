import { ReadingQualityFlag } from '@prisma/client';

export interface IrrigationGuidanceResult {
  zoneId: string;
  zoneCode: string;
  zoneName: string;
  farmId: string;
  status: 'IRRIGATE_RECOMMENDED' | 'OPTIMAL' | 'DELAY_RAIN' | 'CHECK_REQUIRED';
  actionTitle: string;
  reason: string;
  scientificBasis: string;
  soilMoisturePct: number | null;
  soilPh: number | null;
  soilTempC: number | null;
  soilEcUsCm: number | null;
  freshnessHours: number | null;
  qualityFlag: ReadingQualityFlag | 'NO_DATA';
  needsVerificationTask: boolean;
}

/**
 * Automatically evaluates reading physical plausibility & freshness (FR-17, FR-41).
 */
export function evaluateReadingQuality(input: {
  soilMoisturePct?: number | null;
  soilPh?: number | null;
  soilTempC?: number | null;
  soilEcUsCm?: number | null;
  explicitFlag?: ReadingQualityFlag;
}): ReadingQualityFlag {
  if (input.explicitFlag) return input.explicitFlag;

  if (
    (input.soilMoisturePct != null && (input.soilMoisturePct < 5 || input.soilMoisturePct > 95)) ||
    (input.soilPh != null && (input.soilPh < 3.5 || input.soilPh > 9.8)) ||
    (input.soilTempC != null && (input.soilTempC < 2 || input.soilTempC > 55)) ||
    (input.soilEcUsCm != null && input.soilEcUsCm > 8000)
  ) {
    return ReadingQualityFlag.OUTLIER;
  }
  return ReadingQualityFlag.VALID;
}

/**
 * FAO 56 Citrus Root-Zone Moisture & Weather Irrigation Guidance Engine (FR-33).
 * Never actuates pumps automatically — strictly produces explained decision support.
 */
export function computeZoneIrrigationGuidance(params: {
  zoneId: string;
  zoneCode: string;
  zoneName: string;
  farmId: string;
  latestReading: {
    soilMoisturePct: number | null;
    soilPh: number | null;
    soilTempC: number | null;
    soilEcUsCm: number | null;
    qualityFlag: ReadingQualityFlag;
    measuredAt: Date;
  } | null;
  expectedRainMm: number;
  expectedRainProbPct: number;
}): IrrigationGuidanceResult {
  const basis = 'منهجية FAO 56 (الفصل الثامن — ميزانية ماء التربة للحمضيات) · إرشاد قرار بدون تشغيل آلي للمضخات';

  if (!params.latestReading || params.latestReading.soilMoisturePct === null) {
    return {
      zoneId: params.zoneId,
      zoneCode: params.zoneCode,
      zoneName: params.zoneName,
      farmId: params.farmId,
      status: 'CHECK_REQUIRED',
      actionTitle: 'تحديث قياس الحساس مطلوب',
      reason: 'لا توجد قراءة رطوبة تربة مسجّلة لهذا القطاع بعد؛ يرجى تسجيل قراءة أو فحص عقدة الحساس.',
      scientificBasis: basis,
      soilMoisturePct: null,
      soilPh: null,
      soilTempC: null,
      soilEcUsCm: null,
      freshnessHours: null,
      qualityFlag: 'NO_DATA',
      needsVerificationTask: true,
    };
  }

  const r = params.latestReading;
  const moisture = r.soilMoisturePct;
  if (moisture === null) {
    return {
      zoneId: params.zoneId,
      zoneCode: params.zoneCode,
      zoneName: params.zoneName,
      farmId: params.farmId,
      status: 'CHECK_REQUIRED',
      actionTitle: 'تحديث قياس الحساس مطلوب',
      reason: 'لا توجد قراءة رطوبة تربة مسجّلة لهذا القطاع بعد.',
      scientificBasis: basis,
      soilMoisturePct: null,
      soilPh: r.soilPh,
      soilTempC: r.soilTempC,
      soilEcUsCm: r.soilEcUsCm,
      freshnessHours: null,
      qualityFlag: 'NO_DATA',
      needsVerificationTask: true,
    };
  }
  const freshnessHours = Math.round(
    ((Date.now() - new Date(r.measuredAt).getTime()) / (1000 * 60 * 60)) * 10,
  ) / 10;

  // Stale (> 36h) or Outlier reading -> trigger verification task (FR-41)
  if (r.qualityFlag === ReadingQualityFlag.OUTLIER || r.qualityFlag === ReadingQualityFlag.STALE || freshnessHours > 36) {
    return {
      zoneId: params.zoneId,
      zoneCode: params.zoneCode,
      zoneName: params.zoneName,
      farmId: params.farmId,
      status: 'CHECK_REQUIRED',
      actionTitle: 'يلزم تحقق ميداني من الحساس والتربة',
      reason:
        r.qualityFlag === ReadingQualityFlag.OUTLIER
          ? 'القراءة الحالية خارج النطاق الفيزيائي المعتاد (شاذة)؛ يُوصى بفحص معايرة الحساس وخط التنقيط قبل تعديل الري.'
          : `آخر قراءة أقدم من 36 ساعة (${freshnessHours} ساعة)؛ لا تُبنى توصية ري دقيقة على قراءة قديمة.`,
      scientificBasis: basis,
      soilMoisturePct: moisture,
      soilPh: r.soilPh,
      soilTempC: r.soilTempC,
      soilEcUsCm: r.soilEcUsCm,
      freshnessHours,
      qualityFlag: freshnessHours > 36 && r.qualityFlag === ReadingQualityFlag.VALID ? ReadingQualityFlag.STALE : r.qualityFlag,
      needsVerificationTask: true,
    };
  }

  // Low soil moisture (< 45%)
  if (moisture < 45) {
    if (params.expectedRainProbPct >= 60 && params.expectedRainMm >= 5) {
      return {
        zoneId: params.zoneId,
        zoneCode: params.zoneCode,
        zoneName: params.zoneName,
        farmId: params.farmId,
        status: 'DELAY_RAIN',
        actionTitle: 'مراجعة وتأجيل جزئي بسبب توقع الأمطار',
        reason: `رطوبة التربة منخفضة (${moisture}%) لكن التوقع الجوي يشير لهطول ${params.expectedRainMm} ملم باحتمال ${params.expectedRainProbPct}%؛ يُنصح بري خفيف وتقييم الهطول الفعلي.`,
        scientificBasis: basis,
        soilMoisturePct: moisture,
        soilPh: r.soilPh,
        soilTempC: r.soilTempC,
        soilEcUsCm: r.soilEcUsCm,
        freshnessHours,
        qualityFlag: r.qualityFlag,
        needsVerificationTask: false,
      };
    }

    return {
      zoneId: params.zoneId,
      zoneCode: params.zoneCode,
      zoneName: params.zoneName,
      farmId: params.farmId,
      status: 'IRRIGATE_RECOMMENDED',
      actionTitle: 'يُوصى بري صباحي وفحص نقاطات التنقيط',
      reason: `انخفضت رطوبة التربة في منطقة الجذور إلى ${moisture}% (أقل من الحد المرجعي 45%) مع توقع أمطار منخفض (${params.expectedRainProbPct}%)؛ يُوصى بدورة ري بالتنقيط وإعادة القياس بعد 12 ساعة.`,
      scientificBasis: basis,
      soilMoisturePct: moisture,
      soilPh: r.soilPh,
      soilTempC: r.soilTempC,
      soilEcUsCm: r.soilEcUsCm,
      freshnessHours,
      qualityFlag: r.qualityFlag,
      needsVerificationTask: moisture < 38,
    };
  }

  // Excess moisture (> 72%)
  if (moisture > 72) {
    return {
      zoneId: params.zoneId,
      zoneCode: params.zoneCode,
      zoneName: params.zoneName,
      farmId: params.farmId,
      status: 'CHECK_REQUIRED',
      actionTitle: 'إيقاف الري مؤقتًا وفحص تصريف التربة',
      reason: `رطوبة التربة مرتفعة (${moisture}% > 72%)؛ استمرار الري قد يرفع خطر تعفّن جذور الليمون وتبقّع الأوراق.`,
      scientificBasis: basis,
      soilMoisturePct: moisture,
      soilPh: r.soilPh,
      soilTempC: r.soilTempC,
      soilEcUsCm: r.soilEcUsCm,
      freshnessHours,
      qualityFlag: r.qualityFlag,
      needsVerificationTask: true,
    };
  }

  // Optimal range (45% - 72%)
  const phNote =
    r.soilPh !== null && (r.soilPh < 6.0 || r.soilPh > 7.3)
      ? ` مع ملاحظة أن حموضة التربة (pH=${r.soilPh}) تقترب من الحد الطرفي وتحتاج متابعة.`
      : '';

  return {
    zoneId: params.zoneId,
    zoneCode: params.zoneCode,
    zoneName: params.zoneName,
    farmId: params.farmId,
    status: 'OPTIMAL',
    actionTitle: 'الرطوبة ضمن النطاق المثالي — استمر على الجدول الحالي',
    reason: `رطوبة التربة الحجمية (${moisture}%) متوازنة ضمن النطاق المثالي للحمضيات (45%–68%) ودرجة حرارة التربة ${r.soilTempC ?? '—'}°C.${phNote}`,
    scientificBasis: basis,
    soilMoisturePct: moisture,
    soilPh: r.soilPh,
    soilTempC: r.soilTempC,
    soilEcUsCm: r.soilEcUsCm,
    freshnessHours,
    qualityFlag: r.qualityFlag,
    needsVerificationTask: false,
  };
}
