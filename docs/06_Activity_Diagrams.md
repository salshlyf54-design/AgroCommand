# مخطط الأنشطة الشامل بمسارات الأدوار — UML 2.5 Activity Diagram (البند 5.3 د — ص 7)

يغطي هذا المخطط المعياري دورة العمل الكاملة لنظام **AgroCommand** عبر **5 مسارات أدوار (`Swimlanes`)**: المشرف الزراعي، خادم `NestJS + PostgreSQL`، منظومة الدرون والحساسات (`ESP32 / FAO 56`)، المراجع الزراعي، ومالك المزرعة — مع إبراز المسار الرئيسي للمقرر (`P01`: ملاحظة نصية «اصفرار الأوراق» دون اشتراط صورة أو تشخيص آلي) وبوابات الأمان الإلزامية (`401` و`400` و`403`).

- **الصورة عالية الدقة (`2600×1840` PNG):** [AgroCommand_Activity_Diagram.png](diagrams/AgroCommand_Activity_Diagram.png)
- **المخطط المتجهي (`SVG`):** [AgroCommand_Activity_Diagram.svg](diagrams/AgroCommand_Activity_Diagram.svg)
- **ملف Word الأفقي الجاهز للطباعة (`Landscape A4`):** [AgroCommand_Activity_Diagram.docx](AgroCommand_Activity_Diagram.docx)

![مخطط الأنشطة الشامل بمسارات الأدوار — AgroCommand UML 2.5 Activity Diagram](diagrams/AgroCommand_Activity_Diagram.png)

---

## أبرز الفجوات المُصحّحة مقارنة بالمسودة السابقة
1. **إضافة 5 مسارات أدوار (`Swimlanes`)** للفصل الواضح بين مسؤوليات المشرف والخادم والدرون/الحساسات والمراجع الزراعي والمالك.
2. **دعم مساري الفحص:** إدراج المسار اليدوي («اصفرار الأوراق» دون صورة أو تشخيص AI) إلى جانب رفع الصور الفعلية ومسح الدرون المشروط بفحص الجاهزية (`FR-09`: البطارية ≥ 40%، `GPS ≥ 8`، الرياح آمنة).
3. **استكمال دورة المتابعة المغلقة:** فتح الحالة ← التوصية العلمية واعتماد المراجع ← إسناد المهمة وتنفيذ العملية الزراعية ← مراجعة قبل/بعد (`IMPROVED → CLOSED` أو `REOPENED`).
4. **بوابة عزل المزارع (`403 Forbidden`):** إخضاع جميع طلبات المالك لتحقق العضوية في الخادم قبل عرض اللوحة وتصدير التقرير الثابت.

## مخطط Mermaid المرجعي السريع
```mermaid
flowchart TD
    Start(["بداية: تسجيل دخول المشرف (W001)"]) --> AuthCheck{"بيانات صحيحة\nوحساب ACTIVE؟"}
    AuthCheck -- "لا" --> Err401["رفض الطلب 401 Unauthorized"] --> Start
    AuthCheck -- "نعم" --> IssueJWT["إصدار JWT وتحميل العضويات + AuditLog"]
    IssueJWT --> SelectScope["اختيار المزرعة والقطاع (SQ) والشجرة (QR)"]
    SelectScope --> InspMode{"مسار الفحص؟"}
    InspMode -- "ملاحظة نصية (P01)" --> ManualObs["تسجيل «اصفرار الأوراق» دون صورة أو AI"]
    InspMode -- "مسح درون / صورة" --> Preflight["فحص جاهزية الدرون (بطارية ≥ 40% · GPS ≥ 8 · رياح)"]
    Preflight --> DroneOK{"الدرون جاهز؟"}
    DroneOK -- "لا" --> Abort400["منع الإقلاع 400"] --> Preflight
    DroneOK -- "نعم" --> FlyUpload["تنفيذ المسح ورفع الصور الميدانية"]
    ManualObs --> Persist["التحقق من العضوية وحفظ البيانات في PostgreSQL"]
    FlyUpload --> Persist
    Sensors["قراءات حساسات ESP32/الطقس + FAO 56"] -.-> Persist
    Persist --> NeedCase{"توجد أعراض أو تجاوز عتبة؟"}
    NeedCase -- "لا" --> OwnerIso
    NeedCase -- "نعم" --> OpenCase["فتح حالة OPEN + تنبيه UNREAD للمالك"]
    OpenCase --> RecTask["إضافة توصية بالمصدر العلمي وإسناد مهمة متابعة"]
    RecTask --> Reviewer{"اعتماد المراجع للتوصية والدليل؟"}
    Reviewer -- "رفض/تعديل" --> RecTask
    Reviewer -- "APPROVED" --> Exec["تنفيذ المهمة والعملية الزراعية (DONE)"]
    Exec --> FollowUp["مراجعة قبل/بعد (FollowUpReview)"]
    FollowUp --> Improved{"تحسّنت الحالة؟"}
    Improved -- "لا (REOPENED)" --> RecTask
    Improved -- "نعم (IMPROVED)" --> CloseCase["إغلاق الحالة CLOSED مع حفظ السجل"]
    CloseCase --> OwnerIso{"عضوية مخوّلة للمالك؟"}
    OwnerIso -- "مزرعة أخرى" --> Err403["حظر الوصول 403 Forbidden"] --> EndStop(["نهاية"])
    OwnerIso -- "مخوّل (200 OK)" --> Report["عرض اللوحة وتصدير التقرير الثابت (JSONB/CSV/PDF)"] --> EndOk(["نهاية"])
```
