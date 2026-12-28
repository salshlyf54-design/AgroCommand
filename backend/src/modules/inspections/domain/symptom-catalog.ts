// Structured lemon/citrus symptom guide inspired by agricultural field references
// (UF/IFAS Citrus Production Guide, Vegalab, Plant Doctor, Doofer).
// Purely assistive field vocabulary — NOT an automated medical/chemical prescription.
export interface CitrusSymptomGuideItem {
  label: string;
  category: string;
  possibleCauses: string;
  fieldCheckHint: string;
}

export const CITRUS_SYMPTOM_CATALOG: CitrusSymptomGuideItem[] = [
  {
    label: 'اصفرار الأوراق',
    category: 'تغير لون الأوراق',
    possibleCauses: 'نقص عناصر غذائية (الحديد/النيتروجين)، إجهاد مائي/تعفن جذور، أو اشتباه اخضرار الحمضيات (HLB).',
    fieldCheckHint: 'افحص هل الاصفرار متماثل بين العروق أم مبرقش غير منتظم، وتأكد من رطوبة منطقة الجذور.',
  },
  {
    label: 'تبقّع الأوراق',
    category: 'بقع وتقرحات',
    possibleCauses: 'تقرح الحمضيات أو بقع فطرية/بكتيرية مرتبطة بالرطوبة العالية.',
    fieldCheckHint: 'وثّق موضع البقع (سطح علوي/سفلي) ووجود هالة صفراء حول البقعة.',
  },
  {
    label: 'التفاف الأوراق وتجعدها',
    category: 'تشوه النموات',
    possibleCauses: 'صانعات أنفاق أوراق الحمضيات، حشرات المن/البسيلا، أو إجهاد حراري.',
    fieldCheckHint: 'افحص السطح السفلي للأوراق الحديثة بحثًا عن أنفاق فضية أو حشرات ماصة.',
  },
  {
    label: 'أنفاق متعرجة في الورقة',
    category: 'آفات حشرية',
    possibleCauses: 'يرقات صانعة أنفاق الحمضيات على النموات الغضة.',
    fieldCheckHint: 'سجّل نسبة النموات الجديدة المتأثرة وتجنب الإفراط في التسميد النيتروجيني.',
  },
  {
    label: 'ندوة عسلية أو حشرات قشرية/بسيلا',
    category: 'آفات ماصة للعصارة',
    possibleCauses: 'البسيلا الآسيوية أو الحشرات القشرية والبق الدقيقي.',
    fieldCheckHint: 'تأكد من وجود عفن هبابي أسود أو حشرات صغيرة على البراعم الحديثة.',
  },
  {
    label: 'ذبول أو جفاف أطراف الأغصان',
    category: 'إجهاد وجذور',
    possibleCauses: 'اختلال انتظام الري أو ضعف تصريف التربة أو إصابة جذرية.',
    fieldCheckHint: 'راجع آخر عملية ري وافحص نقاط التنقيط وحالة التربة حول الشجرة.',
  },
];
