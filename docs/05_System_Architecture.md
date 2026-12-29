# مخطط معمارية النظام الشامل — AgroCommand System Architecture Diagram

يوضّح هذا المخطط المعماري الكامل فصل التطبيقين (`React + TypeScript` للواجهة و`NestJS + TypeScript` للخادم الخلفي)، وآلية التواصل عبر `RESTful API` و`JWT`، وطبقات الخادم الأربع النظيفة المطلوبة في البند `6.1` (ص 8) من ملف متطلبات المقرر، والتشغيل المعزول عبر `Docker Compose` مع سلسلة الأمان وبوابة الاختبارات `CI/CD` ومسارات التوسّع المستقبلية.

- **صورة المخطط عالية الدقة (`2720×1920` PNG):** [AgroCommand_System_Architecture.png](diagrams/AgroCommand_System_Architecture.png)
- **المخطط المتجهي (`SVG`):** [AgroCommand_System_Architecture.svg](diagrams/AgroCommand_System_Architecture.svg)
- **ملف Word الأفقي الجاهز للطباعة (`Landscape A4` — صفحتان):** [AgroCommand_System_Architecture.docx](AgroCommand_System_Architecture.docx)

![مخطط معمارية النظام الشامل — AgroCommand System Architecture Diagram](diagrams/AgroCommand_System_Architecture.png)

---

## مخطط Mermaid المصدري المطابق للبيئة الفعلية

```mermaid
flowchart TB
    Browser["متصفح المستخدم (4 أدوار)\nالمدير / المالك / المشرف / المراجع"]
    FieldHW["المنظومات الميدانية\nحساسات ESP32/RS485 · طائرة DJI Drone"]

    subgraph Docker["بيئة Docker Compose المعزولة (agrocommand_default)"]
        subgraph FE["agrocommand-frontend (Port 127.0.0.1:3000 -> Nginx 80)"]
            Nginx["Nginx Reverse Proxy\nStatic Vite SPA + /api/v1/* & /uploads/* Proxy"]
            ReactApp["React 18 + TypeScript (Feature-Based RTL — 13 Feature Folders)\nauth | dashboard | farms | zones | trees | inspections | cases | tasks | sensors | drones | assistant | reports | users"]
        end

        subgraph BE["agrocommand-backend (Port 127.0.0.1:4000 — NestJS + TypeScript — 13 Modules)"]
            Presentation["1. Presentation Layer\nControllers, ValidationPipe, Multer FileInterceptor, JwtAuthGuard (401), SystemRolesGuard, FarmAccessGuard (403)"]
            Application["2. Application Layer\n13 Use-Case Services & DTOs + Snapshot JSONB & CSV Exporter"]
            Domain["3. Domain Layer\nPure Business Rules: FAO 56 Irrigation, Drone Preflight (FR-09), Spatial Clustering (FR-40), Field Priorities (FR-36), Citrus Atlas"]
            Infrastructure["4. Infrastructure Layer\nPrismaService, Repositories, FarmAccessService, AuditService, bcryptjs, Uploads Disk Storage"]
        end

        subgraph DB["agrocommand-db (Port 127.0.0.1:5435 -> 5432)"]
            PG[("PostgreSQL 17 · agrocommand\n21 Tables · 24 Enums\nVolume: agrocommand_pgdata")]
        end
        Uploads[("Docker Volume\nagrocommand_uploads\n/app/uploads/inspections/*")]
    end

    Browser -->|"HTTP (RTL Web UI)"| Nginx
    FieldHW -->|"REST JSON + JWT"| Nginx
    Nginx <--> ReactApp
    Nginx -->|"Proxy /api/v1/* & /uploads/*"| Presentation
    Presentation --> Application --> Domain --> Infrastructure
    Infrastructure <-->|"Prisma Client + Migrations"| PG
    Infrastructure <-->|"Multipart Photos"| Uploads
```

---

## وحدات الخادم الخلفي (`backend/src/modules` — 13 موديولًا مستقلًا)
1. `auth`: المصادقة بـ`JWT`، التحقق من تجزئة `bcryptjs`، منع الحسابات المعطلة (`401`)، وجلب الملف الشخصي والعضويات.
2. `users`: إدارة المستخدمين وتفعيل/تعطيل الحسابات وتعيين/إلغاء عضويات المزارع (`OWNER` / `SUPERVISOR` / `REVIEWER`) حصريًا لـ`ADMIN`.
3. `farms` و`zones` و`trees`: إدارة البنية المكانية والهوية الرقمية لأشجار الليمون (`CRUD` + بطاقات `QR` القابلة للطباعة).
4. `inspections`: تسجيل الملاحظات والفحوص النصية (`MANUAL_OBSERVATION`) مع **رفع صور ميدانية فعلية وفحص جودتها (`M06`)**، وأطلس أعراض الحمضيات المصوّر.
5. `cases`: فتح الحالات، التوصيات الموثّقة بالمصادر واعتمادها من المالك أو المراجع الزراعي (`REVIEWER`)، مراجعة المتابعة قبل/بعد، والإغلاق/إعادة الفتح.
6. `tasks`: إسناد وتحديث مهام المتابعة وتوثيق العمليات الزراعية المنفّذة (`M15`).
7. `sensors`: إدارة عقد الحساسات وقراءات التربة (`رطوبة، حرارة، pH، EC، NPK`) بعلم الجودة، ورصد وتوقّع الطقس، ومحرك **إرشاد الري المفسّر (`FAO 56`)** (`M08`).
8. `drones`: تخطيط وجدولة وفحص جاهزية الإقلاع (`البطارية ≥ 40%، GPS ≥ 8، الرياح`) وبدء/إكمال مهام المسح الجوي بالدرون وربطها بالفحوص (`M05`).
9. `assistant`: المساعد الزراعي العربي الموثّق المقيّد بصلاحيات المزرعة وقاعدة المعرفة الزراعية المعتمدة بإصداراتها (`M10` و`M13`).
10. `dashboard` و`reports`: مؤشرات لوحة التحكم الحية (بما فيها التجمع المكاني `FR-40` وأولويات الفحص `FR-36`)، التقارير الثابتة (`snapshot_json`)، التصدير بصيغتي `PDF` و`CSV`، تسجيل المشاركة، وإقرار/تصعيد التنبيهات.
