# مخططات التسلسل — Sequence Diagrams (البند 5.3 هـ — ص 7)

## 1. مخطط التسلسل الأول: تسجيل الدخول وإصدار رمز JWT
```mermaid
sequenceDiagram
    actor User as المستخدم (المشرف / المالك / المدير)
    participant UI as React Frontend (W001)
    participant Ctrl as AuthController (Presentation)
    participant Svc as AuthService (Application)
    participant DB as PostgreSQL via Prisma

    User->>UI: إدخال البريد الإلكتروني وكلمة المرور
    UI->>Ctrl: POST /api/v1/auth/login
    Ctrl->>Ctrl: ValidationPipe (LoginDto)
    Ctrl->>Svc: login(dto)
    Svc->>DB: findUnique(user by email + active memberships)
    DB-->>Svc: سجل المستخدم (passwordHash, status, memberships)
    alt الحساب غير موجود أو DISABLED أو كلمة المرور خاطئة
        Svc-->>Ctrl: UnauthorizedException (401)
        Ctrl-->>UI: 401 + رسالة خطأ عربية واضحة
        UI-->>User: عرض رسالة رفض الدخول
    else بيانات صحيحة وحساب ACTIVE
        Svc->>Svc: bcrypt.compare(password, passwordHash)
        Svc->>Svc: jwtService.signAsync({ sub, email, systemRole })
        Svc->>DB: insert audit_logs (action = LOGIN)
        Svc-->>Ctrl: { accessToken, user (بدون passwordHash) }
        Ctrl-->>UI: 200 OK
        UI->>UI: حفظ JWT والتوجيه إلى لوحة التحكم
    end
```

## 2. مخطط التسلسل الثاني: تسجيل ملاحظة «اصفرار الأوراق» ← فتح حالة ← إسناد مهمة متابعة
```mermaid
sequenceDiagram
    actor Sup as المشرف الزراعي
    participant UI as React (Inspections & Cases)
    participant API as NestJS Controllers & Guards
    participant Svc as Inspections / Cases / Tasks Services
    participant DB as PostgreSQL (Prisma)

    Sup->>UI: اختيار المزرعة والشجرة وكتابة «اصفرار الأوراق»
    UI->>API: POST /api/v1/inspections (Bearer JWT)
    API->>Svc: JwtAuthGuard + FarmAccessService.assertFarmAccess(SUPERVISOR)
    Svc->>DB: INSERT inspections (method=MANUAL_OBSERVATION, observation_text)
    DB-->>Svc: سجل الملاحظة (inspectionId)
    Svc-->>UI: 201 Created (Inspection)

    Sup->>UI: فتح حالة زراعية من الملاحظة
    UI->>API: POST /api/v1/cases { inspectionId, title, priority }
    API->>Svc: CasesService.create()
    Svc->>DB: INSERT agricultural_cases (diagnosis_ref = NULL)
    Svc->>DB: INSERT alerts (UNREAD للمالك)
    DB-->>Svc: سجل الحالة (caseId, caseCode)
    Svc-->>UI: 201 Created (AgriculturalCase)

    Sup->>UI: إسناد مهمة متابعة بموعد استحقاق
    UI->>API: POST /api/v1/tasks { caseId, title, dueDate }
    API->>Svc: TasksService.create()
    Svc->>DB: INSERT field_tasks + UPDATE case status = ASSIGNED
    DB-->>Svc: سجل المهمة (taskId, taskCode)
    Svc-->>UI: 201 Created (FieldTask)
```

## 3. مخطط التسلسل الثالث: عرض النتيجة للمالك المخوّل مقابل منع حساب مزرعة أخرى (403)
```mermaid
sequenceDiagram
    actor OwnerA as مالك المزرعة الشمالية (مخوّل)
    actor OwnerB as مالك مزرعة الوادي (غير مخوّل)
    participant API as CasesController + JwtAuthGuard
    participant Access as FarmAccessService
    participant DB as PostgreSQL (Prisma)

    OwnerA->>API: GET /api/v1/cases/{caseId} (Bearer JWT_A)
    API->>DB: findById(caseId)
    DB-->>API: Case (farmId = NorthFarm)
    API->>Access: assertFarmAccess(OwnerA, NorthFarm)
    Access->>DB: findFirst(farm_memberships: user=OwnerA, farm=NorthFarm, ACTIVE)
    DB-->>Access: Membership (OWNER)
    Access-->>API: مسموح
    API-->>OwnerA: 200 OK (تفاصيل الحالة + الملاحظة + المهام + المتابعة)

    OwnerB->>API: GET /api/v1/cases/{caseId} (Bearer JWT_B)
    API->>DB: findById(caseId)
    DB-->>API: Case (farmId = NorthFarm)
    API->>Access: assertFarmAccess(OwnerB, NorthFarm)
    Access->>DB: findFirst(farm_memberships: user=OwnerB, farm=NorthFarm, ACTIVE)
    DB-->>Access: null (لا توجد عضوية)
    Access-->>API: ForbiddenException (403)
    API-->>OwnerB: 403 Forbidden (غير مصرح لك بالوصول إلى بيانات هذه المزرعة)
```
