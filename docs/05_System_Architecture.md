# مخطط معمارية النظام — System Architecture Diagram

يوضّح المخطط التالي فصل التطبيقين (`Frontend` و`Backend`)، وآلية التواصل عبر `RESTful API` و`JWT`، وطبقات الخادم الأربع المطلوبة في البند `6.1` (ص 8) من ملف متطلبات المقرر، والتشغيل المعزول عبر `Docker Compose`.

```mermaid
flowchart TB
    Browser["متصفح المستخدم\n(المدير / المشرف / المالك)"]

    subgraph Docker["بيئة Docker Compose المعزولة (agrocommand_default)"]
        subgraph FE["حاوية الواجهة الأمامية: agrocommand-frontend (Port 3000 -> Nginx 80)"]
            Nginx["Nginx Reverse Proxy\nStatic SPA + /api/* & /uploads/* Proxy"]
            ReactApp["React + TypeScript (Feature-Based RTL — 12 Modules)\nauth | dashboard | farms | zones | sensors | drones | inspections | cases | tasks | assistant | reports | users"]
        end

        subgraph BE["حاوية الواجهة الخلفية: agrocommand-backend (Port 4000 — NestJS + TypeScript — 13 Modules)"]
            Presentation["1. Presentation Layer\nControllers, Routes, FileInterceptor, JwtAuthGuard, SystemRolesGuard, ValidationPipe"]
            Application["2. Application Layer\nUse-Case Services & DTOs (Auth, Users, Farms, Zones, Trees, Inspections, Cases, Tasks, Sensors, Drones, Assistant, Dashboard, Reports)"]
            Domain["3. Domain Layer\nPure Business Rules (Auth, Cases, FAO 56 Irrigation Guidance, Drone Preflight Safety, Citrus Atlas)"]
            Infrastructure["4. Infrastructure Layer\nPrismaService, Repositories, AuditService, FarmAccessService, Uploads Storage Volume"]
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

## وحدات الخادم الخلفي (`backend/src/modules` — 13 موديولًا مستقلًا)
1. `auth`: المصادقة بـ`JWT`، التحقق من تجزئة `bcryptjs`، منع الحسابات المعطلة، وجلب الملف الشخصي والعضويات.
2. `users`: إدارة المستخدمين وتفعيل/تعطيل الحسابات وتعيين/إلغاء عضويات المزارع (`OWNER` / `SUPERVISOR` / `REVIEWER`) حصريًا لـ`ADMIN`.
3. `farms` و`zones` و`trees`: إدارة البنية المكانية والهوية الرقمية لأشجار الليمون (`CRUD` + بطاقات `QR` القابلة للطباعة).
4. `inspections`: تسجيل الملاحظات والفحوص النصية مع **رفع صور ميدانية فعلية وفحص جودتها (`M06`)**، وأطلس أعراض الحمضيات المصوّر.
5. `cases`: فتح الحالات، التوصيات الموثّقة بالمصادر واعتمادها من المالك أو المراجع الزراعي (`REVIEWER`)، مراجعة المتابعة قبل/بعد، والإغلاق/إعادة الفتح.
6. `tasks`: إسناد وتحديث مهام المتابعة وتوثيق العمليات الزراعية المنفّذة (`M15`).
7. `sensors`: إدارة عقد الحساسات وقراءات التربة (`رطوبة، حرارة، pH، EC، NPK`) بعلم الجودة، ورصد وتوقّع الطقس، ومحرك **إرشاد الري المفسّر (`FAO 56`)** (`M08`).
8. `drones`: تخطيط وجدولة وفحص جاهزية الإقلاع (`البطارية، GPS، الرياح`) وبدء/إكمال مهام المسح الجوي بالدرون وربطها بالفحوص (`M05`).
9. `assistant`: المساعد الزراعي العربي الموثّق المقيّد بصلاحيات المزرعة وقاعدة المعرفة الزراعية المعتمدة بإصداراتها (`M10` و`M13`).
10. `dashboard` و`reports`: مؤشرات لوحة التحكم الحية (بما فيها التجمع المكاني `FR-40` وأولويات الفحص `FR-36`)، التقارير الثابتة، التصدير بصيغتي `PDF` و`CSV`، تسجيل المشاركة، وإقرار/تصعيد التنبيهات.
