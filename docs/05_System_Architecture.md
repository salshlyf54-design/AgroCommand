# مخطط معمارية النظام — System Architecture Diagram

يوضّح المخطط التالي فصل التطبيقين (`Frontend` و`Backend`)، وآلية التواصل عبر `RESTful API` و`JWT`، وطبقات الخادم الأربع المطلوبة في البند `6.1` (ص 8) من ملف متطلبات المقرر، والتشغيل المعزول عبر `Docker Compose`.

```mermaid
flowchart TB
    Browser["متصفح المستخدم\n(المدير / المشرف / المالك)"]

    subgraph Docker["بيئة Docker Compose المعزولة (agrocommand_default)"]
        subgraph FE["حاوية الواجهة الأمامية: agrocommand-frontend (Port 3000 -> Nginx 80)"]
            Nginx["Nginx Reverse Proxy\nStatic SPA + /api/* Proxy"]
            ReactApp["React + TypeScript (Feature-Based RTL)\nfeatures/auth | dashboard | farms | inspections | cases | tasks | reports | users"]
        end

        subgraph BE["حاوية الواجهة الخلفية: agrocommand-backend (Port 4000 — NestJS + TypeScript)"]
            Presentation["1. Presentation Layer\nControllers, Routes, JwtAuthGuard, SystemRolesGuard, ValidationPipe, AllExceptionsFilter"]
            Application["2. Application Layer\nUse-Case Services & DTOs (Auth, Users, Farms, Zones, Trees, Inspections, Cases, Tasks, Dashboard, Reports)"]
            Domain["3. Domain Layer\nBusiness Rules (AuthDomainRules, CaseDomainRules, Citrus Symptom Catalog)"]
            Infrastructure["4. Infrastructure Layer\nPrismaService, Module Repositories, AuditService, FarmAccessService"]
        end

        subgraph DB["حاوية قاعدة البيانات: agrocommand-db (Port 5435 -> 5432)"]
            PG[("PostgreSQL 17\nDatabase: agrocommand\nPersistent Volume: agrocommand_pgdata")]
        end
    end

    Browser -->|"HTTP (RTL Web UI)"| Nginx
    Nginx --> ReactApp
    ReactApp -->|"REST JSON + Authorization: Bearer JWT"| Nginx
    Nginx -->|"Proxy /api/v1/*"| Presentation
    Presentation --> Application
    Application --> Domain
    Application --> Infrastructure
    Infrastructure -->|"Prisma Client + Migrations"| PG
```

## وحدات الخادم الخلفي (`backend/src/modules`)
1. `auth`: المصادقة بـ`JWT`، التحقق من تجزئة `bcryptjs`، منع الحسابات المعطلة، وجلب الملف الشخصي والعضويات.
2. `users`: إدارة المستخدمين وتفعيل/تعطيل الحسابات وتعيين/إلغاء عضويات المزارع (حصريًا لـ`ADMIN`).
3. `farms` و`zones` و`trees`: إدارة البنية المكانية والهوية الرقمية لأشجار الليمون (`CRUD` + بحث وتصفية).
4. `inspections`: تسجيل الملاحظات والفحوص النصية دون اشتراط صورة أو AI، ودليل الأعراض الميداني.
5. `cases`: فتح الحالات، التوصيات الموثّقة بالمصادر، مراجعة المتابعة قبل/بعد، والإغلاق/إعادة الفتح مع حفظ التاريخ.
6. `tasks`: إسناد وتحديث مهام المتابعة وتوثيق العمليات الزراعية المنفّذة.
7. `dashboard` و`reports`: احتساب مؤشرات لوحة التحكم والتقارير الثابتة وإدارة التنبيهات وسجل التدقيق مباشرة من `PostgreSQL`.
