// Visual Citrus / Lemon Disease & Symptom Atlas
// Inspired by UF/IFAS Citrus Guide, Vegalab, Plant Doctor, Doofer, and AgroCommand field docs.
// Reference educational vocabulary for field inspections — NOT an automated binding chemical prescription.
export interface CitrusSymptomGuideItem {
  code: string;
  label: string;
  scientificName: string;
  category: string;
  severityLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  imageUrl: string;
  possibleCauses: string;
  fieldCheckHint: string;
  safeActionHint: string;
}

export const CITRUS_SYMPTOM_CATALOG: CitrusSymptomGuideItem[] = [
  {
    code: 'YELLOWING_CHLOROSIS',
    label: 'اصفرار الأوراق',
    scientificName: 'Citrus Chlorosis / HLB Watch',
    category: 'تغيّر لون الأوراق',
    severityLevel: 'HIGH',
    imageUrl: '/images/disease-yellowing.jpg',
    possibleCauses:
      'نقص عناصر غذائية (الحديد أو النيتروجين)، إجهاد مائي/تعفّن جذور، أو اشتباه مرض اخضرار الحمضيات (HLB).',
    fieldCheckHint:
      'افحص هل الاصفرار متماثل بين العروق أم مبرقش غير منتظم، وتحقّق من رطوبة منطقة الجذور وانتظام التنقيط.',
    safeActionHint:
      'افتح حالة متابعة وجدول فحصًا للتربة/الجذور مع عرض عيّنة على مختص زراعي قبل أي تسميد أو علاج كيميائي.',
  },
  {
    code: 'CITRUS_CANKER',
    label: 'تبقّع الأوراق وتقرح الحمضيات',
    scientificName: 'Xanthomonas citri (Citrus Canker)',
    category: 'بقع وتقرحات بكتيرية/فطرية',
    severityLevel: 'CRITICAL',
    imageUrl: '/images/disease-canker.jpg',
    possibleCauses:
      'تقرّح الحمضيات البكتيري أو التبقّع الحمضي المرتبط بارتفاع الرطوبة وتناثر مياه الري.',
    fieldCheckHint:
      'وثّق وجود بقع بنية فلينية بارزة محاطة بهالة صفراء على سطحي الورقة أو الثمار.',
    safeActionHint:
      'اعزل تقليم الأغصان المتأثرة وعقّم الأدوات ووجّه الحالة لمراجعة مختص زراعي لتحديد الإجراء الوقائي المناسب.',
  },
  {
    code: 'LEAF_MINER',
    label: 'التفاف الأوراق وصانعة الأنفاق',
    scientificName: 'Phyllocnistis citrella (Citrus Leafminer)',
    category: 'آفات حشرية وتشوه النموات',
    severityLevel: 'MEDIUM',
    imageUrl: '/images/disease-leafminer.jpg',
    possibleCauses:
      'يرقات صانعة أنفاق أوراق الحمضيات التي تتغذى داخل النموات الحديثة الغضّة مسببة التفافها وتجعدها.',
    fieldCheckHint:
      'افحص السطح السفلي للأوراق الحديثة بحثًا عن أنفاق فضية متعرجة ولامعة.',
    safeActionHint:
      'تجنّب الإفراط في التسميد النيتروجيني الذي يحفّز النموات الغضّة وتابع نسبة الانتشار بإعادة معاينة بعد 7 أيام.',
  },
  {
    code: 'PSYLLID_SCALE',
    label: 'البسيلا والحشرات القشرية والندوة العسلية',
    scientificName: 'Diaphorina citri / Scale Insects',
    category: 'آفات ماصّة للعصارة',
    severityLevel: 'HIGH',
    imageUrl: '/images/disease-psyllid.jpg',
    possibleCauses:
      'بسيلا الحمضيات الآسيوية (الناقل الرئيسي لاخضرار الحمضيات) أو الحشرات القشرية والمن والندوة العسلية.',
    fieldCheckHint:
      'تحقق من وجود حشرات بنية صغيرة مائلة على البراعم الحديثة أو إفرازات لزجة (ندوة عسلية) وعفن هبابي.',
    safeActionHint:
      'افتح حالة عالية الأولوية مع مسح للأشجار المجاورة في نفس المربع واستشارة مختص المكافحة المتكاملة.',
  },
  {
    code: 'WILTING_STRESS',
    label: 'ذبول وجفاف أطراف الأغصان',
    scientificName: 'Root / Water Stress & Dieback',
    category: 'إجهاد مائي وجذري',
    severityLevel: 'MEDIUM',
    imageUrl: '/images/disease-wilting.jpg',
    possibleCauses:
      'اختلال انتظام الري، انسداد نقاط التنقيط، ملوحة التربة، أو ضعف تصريف منطقة الجذور.',
    fieldCheckHint:
      'راجع سجل آخر عملية ري وافحص خطوط التنقيط ورطوبة التربة على عمق الجذور.',
    safeActionHint:
      'سجّل مهمة تحقق فوري لشبكة التنقيط واضبط جدول الري وتابع استجابة الشجرة خلال 3–5 أيام.',
  },
  {
    code: 'HEALTHY_REF',
    label: 'حالة سليمة ونمو خضري سليم',
    scientificName: 'Healthy Citrus Canopy (Baseline)',
    category: 'مرجع سليم',
    severityLevel: 'LOW',
    imageUrl: '/images/disease-healthy.jpg',
    possibleCauses:
      'أوراق خضراء داكنة لامعة خالية من التبقّع والالتفاف والاصفرار؛ مؤشر إيجابي لانتظام الري والتغذية.',
    fieldCheckHint:
      'استخدم هذه الصورة كمرجع مقارنة عند إعادة المعاينة (قبل/بعد) لتوثيق تحسّن الحالة وإغلاقها.',
    safeActionHint:
      'استمر في الفحص الدوري وتوثيق العمليات الزراعية المنتظمة للحفاظ على تغطية فحص عالية.',
  },
];
