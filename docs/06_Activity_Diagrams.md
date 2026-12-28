# مخططات النشاط — Activity Diagrams (البند 5.3 د — ص 7)

## 1. مخطط النشاط الرئيسي: رحلة الملاحظة على شجرة ليمون حتى عرض النتيجة وإغلاق الحالة
```mermaid
flowchart TD
    Start(["بداية: تسجيل دخول المشرف الزراعي"]) --> AuthCheck{"هل بيانات الدخول\nصحيحة والحساب نشط؟"}
    AuthCheck -- "لا" --> Err401["رفض الطلب (401)\nوعرض رسالة خطأ واضحة"] --> EndFail(["نهاية"])
    AuthCheck -- "نعم" --> IssueJWT["إصدار رمز JWT وتحديد المزارع المخوّلة"]
    IssueJWT --> SelectScope["اختيار المزرعة والمنطقة الزراعية وشجرة الليمون"]
    SelectScope --> RecordObs["تسجيل ملاحظة نصية «اصفرار الأوراق»\n(دون اشتراط صورة أو تشخيص آلي)"]
    RecordObs --> ValidateObs{"هل المدخلات صالحة\nوالعضوية فعّالة؟"}
    ValidateObs -- "لا" --> Err400["رفض بـ 400 (تحقق) أو 403 (صلاحية)"] --> SelectScope
    ValidateObs -- "نعم" --> SaveObs["حفظ الملاحظة في جدول inspections\nوتسجيل الحدث في audit_logs"]
    SaveObs --> OpenCase["فتح حالة زراعية مرتبطة بالملاحظة\nوإنشاء تنبيه تلقائي للمالك"]
    OpenCase --> AddRec["توثيق توصية زراعية بالسبب والمصدر العلمي"]
    AddRec --> AssignTask["إسناد مهمة متابعة بموعد استحقاق\n(تتحول الحالة إلى ASSIGNED)"]
    AssignTask --> OwnerCheck["تسجيل دخول المالك المخوّل\nواستعراض اللوحة وتفاصيل الحالة والتنبيه"]
    OwnerCheck --> ExecuteTask["تنفيذ المهمة وتحديث حالتها إلى DONE\nمع ملاحظات التنفيذ"]
    ExecuteTask --> RecordFollowUp["توثيق مراجعة المتابعة قبل/بعد\n(IMPROVED / UNCHANGED / WORSENED)"]
    RecordFollowUp --> Decision{"هل تُغلق الحالة؟"}
    Decision -- "لا (تحتاج متابعة إضافية)" --> AssignTask
    Decision -- "نعم" --> CloseCase["إغلاق الحالة مع سبب الإغلاق\nينخفض عدّاد الحالات المفتوحة ويبقى سجل المتابعة محفوظًا"]
    CloseCase --> EndOk(["نهاية: توثيق مكتمل وقابل للمراجعة"])
```

## 2. مخطط نشاط التحقق من عزل المزارع في الخادم الخلفي
```mermaid
flowchart TD
    Req(["وصول طلب API محمي"]) --> HasJWT{"هل يوجد رمز JWT\nصالح وغير منتهٍ؟"}
    HasJWT -- "لا" --> R401["إرجاع 401 Unauthorized"]
    HasJWT -- "نعم" --> ActiveUser{"هل حالة الحساب\nACTIVE؟"}
    ActiveUser -- "لا" --> R401B["إرجاع 401 Unauthorized (حساب معطّل)"]
    ActiveUser -- "نعم" --> IsAdmin{"هل الدور\nADMIN؟"}
    IsAdmin -- "نعم" --> Allow["تنفيذ العملية والوصول للبيانات"]
    IsAdmin -- "لا" --> CheckMember{"هل للمستخدم عضوية ACTIVE\nفي المزرعة المستهدفة وبالدور المطلوب؟"}
    CheckMember -- "لا" --> R403["إرجاع 403 Forbidden (منع الوصول عبر المزارع)"]
    CheckMember -- "نعم" --> Allow
```
