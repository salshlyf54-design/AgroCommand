# مخططا التسلسل القياسيان — UML 2.5 Sequence Diagrams (البند 5.3 هـ — ص 7)

يقدّم هذا التوثيق **مخططي تسلسل كاملين (`UML 2.5`)** مطابقين بنسبة **100%** لنقاط النهاية الفعلية في الخادم الخلفي (`NestJS + TypeScript`) وقاعدة البيانات (`PostgreSQL 17 / Prisma`) ونتائج الاختبارات الآلية (`test/app.e2e-spec.ts` و`scripts/verify-api.mjs`)، ويعالجان جميع فجوات المسودة السابقة (استبدال «تطبيق الجوال» و«نظام الذكاء الاصطناعي» بالمنصة الفعلية، وإبراز إطارات `alt` لبوابات `401` و`400` و`403`).

- **ملف Word الأفقي الجامع للمخططين + جدول نقاط النهاية (`Landscape A4` — 3 صفحات):** [AgroCommand_Sequence_Diagrams.docx](AgroCommand_Sequence_Diagrams.docx)
- **المخطط الأول (`PNG` / `SVG`):** [AgroCommand_Sequence_1_Core_Workflow.png](diagrams/AgroCommand_Sequence_1_Core_Workflow.png) · [SVG](diagrams/AgroCommand_Sequence_1_Core_Workflow.svg)
- **المخطط الثاني (`PNG` / `SVG`):** [AgroCommand_Sequence_2_Sensors_Drone_Reports.png](diagrams/AgroCommand_Sequence_2_Sensors_Drone_Reports.png) · [SVG](diagrams/AgroCommand_Sequence_2_Sensors_Drone_Reports.svg)

---

## 1. مخطط التسلسل الأول: المصادقة بـJWT والعزل (`403`) ودورة الملاحظة «اصفرار الأوراق» حتى الإغلاق وعرض المالك
![مخطط التسلسل الأول — المصادقة بـJWT والعزل ودورة الملاحظة اصفرار الأوراق](diagrams/AgroCommand_Sequence_1_Core_Workflow.png)

## 2. مخطط التسلسل الثاني: الحساسات و`FAO 56` وفحص جاهزية الدرون ورفع الصور واعتماد المراجع والتقرير الثابت
![مخطط التسلسل الثاني — الحساسات وFAO 56 وفحص الدرون ورفع الصور واعتماد المراجع والتقرير الثابت](diagrams/AgroCommand_Sequence_2_Sensors_Drone_Reports.png)

---

## المخطط النصي المرجعي (Mermaid — المسار الأساسي والعزل)
```mermaid
sequenceDiagram
    actor Sup as المشرف الزراعي
    actor Owner as مالك المزرعة (A / B)
    participant Web as React Web (TS)
    participant API as NestJS + Guards
    participant DB as PostgreSQL (Prisma)

    Sup->>Web: تسجيل الدخول (W001)
    Web->>API: POST /api/v1/auth/login
    API->>DB: findUnique(email + memberships)
    alt بيانات خاطئة أو DISABLED
        API-->>Web: 401 Unauthorized
    else حساب ACTIVE وكلمة مرور صحيحة
        API->>DB: INSERT audit_logs (LOGIN)
        API-->>Web: 200 OK { accessToken (JWT), user }
    end

    Sup->>API: POST /api/v1/inspections (اصفرار الأوراق دون صورة)
    API->>DB: INSERT inspections (MANUAL_OBSERVATION)
    Sup->>API: POST /api/v1/cases { inspectionId, title, priority }
    API->>DB: INSERT agricultural_cases (diagnosis_ref=NULL) + alerts (UNREAD)
    Sup->>API: POST /api/v1/tasks { caseId, assigneeId, dueDate }
    API->>DB: INSERT field_tasks + UPDATE case=ASSIGNED
    Sup->>API: POST /api/v1/cases/:id/follow-ups & /close
    API->>DB: INSERT follow_up_reviews (IMPROVED) + UPDATE case=CLOSED

    alt مالك المزرعة الشمالية (Owner A — عضوية ACTIVE)
        Owner->>API: GET /api/v1/dashboard/summary & /cases/:id (JWT_A)
        API->>DB: verify farm_memberships (OWNER)
        API-->>Owner: 200 OK (المؤشرات + الملاحظة + سجل المتابعة)
    else حساب مزرعة أخرى (Owner B — مزرعة الوادي)
        Owner->>API: GET /api/v1/cases/:id (JWT_B)
        API->>DB: verify farm_memberships -> null
        API-->>Owner: 403 Forbidden (منع الوصول عبر المزارع)
    end
```
