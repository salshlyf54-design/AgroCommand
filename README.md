# AgroCommand — نظام ويب لإدارة ومتابعة صحة مزارع الليمون

## 1. اسم المشروع ووصفه (Project Name & Description)
**AgroCommand (نسخة مقرر هندسة البرمجيات — Web MVP)** هو تطبيق ويب عربي كامل من اليمين إلى اليسار (`RTL`) يفصل بين الواجهة الأمامية (`React + TypeScript`) والخادم الخلفي (`NestJS + TypeScript`) وقاعدة البيانات العلاقية (`PostgreSQL + Prisma`) عبر `RESTful API` ومصادقة `JWT`، لتمكين مزارع الليمون من توثيق الأشجار والملاحظات الميدانية وفتح الحالات الزراعية وإسناد مهام المتابعة وعرض النتائج والمؤشرات الحية لمالك المزرعة مع عزل صارم للبيانات بين المزارع.

## 2. المشكلة التي يعالجها المشروع (Problem Statement)
استنادًا إلى إفادة `P01` الميدانية، تعاني متابعة مزارع الليمون من تشتت الملاحظات اليدوية وصعوبة ربط الأعراض المرصودة بموقع الشجرة وتاريخها، وغياب سجل منظم ينقل الملاحظة إلى حالة ومهمة متابعة ثم يتيح للمالك التحقق من النتيجة ومراقبة التغطية الميدانية.

## 3. الميزات الرئيسية (Main Features)
- **المصادقة وإدارة المستخدمين والعضويات:** تسجيل دخول `JWT` مع تجزئة كلمات المرور (`bcryptjs`)، ومنع الحسابات المعطلة، وإدارة المستخدمين والأدوار (`ADMIN`, `SUPERVISOR`, `OWNER`)، وفرض عزل المزارع في الخادم الخلفي (`401`/`403`).
- **إدارة المزارع والمناطق الزراعية وأشجار الليمون (`CRUD` + بحث وتصفية):** إنشاء/عرض/تعديل/حذف المزارع والمناطق والأشجار مع رموز `QR` فريدة وسجل زمني لكل شجرة.
- **نموذج تسجيل ملاحظة نصية للمشرف (دون صورة أو تشخيص آلي):** تسجيل ملاحظات ميدانية مثل «اصفرار الأوراق» مع دليل أعراض استرشادي للحمضيات وخيار فتح حالة وإسناد متابعة مباشرة.
- **إدارة الحالات والتوصيات والمهام والمتابعة:** فتح حالات مرتبطة بالملاحظة، توثيق التوصيات بالمصادر العلمية واعتمادها، إسناد مهام بمواعيد استحقاق وتحديث حالتها، تسجيل العمليات الزراعية، توثيق مقارنة المتابعة قبل/بعد، وإغلاق/إعادة فتح الحالة مع خفض عدّاد الحالات المفتوحة وحفظ سجل المتابعة.
- **لوحة التحكم والتقارير والتنبيهات الحية:** كافة المؤشرات (تغطية الفحص، الحالات المفتوحة والمغلقة، المهام، الأنشطة الحديثة، والتقارير الثابتة) تُحسب مباشرة من `PostgreSQL` دون أرقام وهمية.

## 4. التقنيات المستخدمة (Technologies Used)
- **Frontend:** `React 18`, `TypeScript`, `Vite`, `React Router`, `Lucide Icons` (واجهة عربية RTL).
- **Backend:** `NestJS 10`, `TypeScript`, `Passport JWT`, `bcryptjs`, `class-validator`, `RESTful API`.
- **Database & ORM:** `PostgreSQL 17` + `Prisma ORM` + `Prisma Migrations`.
- **Containerization & CI/CD:** `Docker`, `Docker Compose`, `Nginx`, `GitHub Actions`, `Jest` + `Supertest`, `Postman`.

## 5. أعضاء الفريق (Team Members)
- **أحمد أحمد مطر** — قائد الفريق (`Team Leader`) · وحدة المزارع والمناطق والتوثيق
- **عاصم صادق** — الخادم الخلفي، المصادقة `JWT`، التفويض وعزل المزارع، والتدقيق
- **محمد العمودي** — قاعدة البيانات `PostgreSQL`/`Prisma`، لوحة التحكم والتقارير، وضمان الجودة
- **علي ضيف الله** — الواجهة الأمامية `React` RTL وهوية التصميم
- **صفوان الشليف** — وحدة الحالات الزراعية والتوصيات ومراجعة المتابعة
- **عبدالرحمن المشرعي** — وحدة الأشجار والملاحظات النصية والمهام الميدانية

## 6. معمارية المشروع ومخططاته (Architecture & Documentation)
جميع وثائق ومخططات المقرر المحدّثة محفوظة في مجلد `docs/`:
- [مقترح المشروع](docs/01_Project_Proposal.md) | [وثيقة SRS](docs/02_SRS.md)
- [مخطط حالات الاستخدام Use Case](docs/03_Use_Case_Diagram.md) | [مخطط ERD](docs/04_ERD_Diagram.md)
- [مخطط المعمارية Architecture](docs/05_System_Architecture.md) | [مخططات النشاط Activity](docs/06_Activity_Diagrams.md) | [مخططات التسلسل Sequence](docs/07_Sequence_Diagrams.md)
- [ربط الواجهات UI Mapping](docs/08_UI_Prototype_Mapping.md) | [التوثيق التقني](docs/09_Technical_Documentation.md) | [أدلة الاختبار](docs/10_Testing_Evidence.md) | [قائمة مطابقة الدكتورة](docs/11_Course_Checklist_Matrix.md)

## 7. التثبيت وإعداد متغيرات البيئة (Installation & Environment — Windows PowerShell)

### المسار الموصى به: التشغيل المعزول عبر Docker Compose
```powershell
# 1) الانتقال إلى مجلد المشروع
Set-Location -LiteralPath "c:\Users\USER\OneDrive\Desktop\مشروع منه"

# 2) (اختياري) نسخ ملف متغيرات البيئة لتخصيص الأسرار
Copy-Item .env.example .env

# 3) بناء وتشغيل قاعدة البيانات PostgreSQL 17 والخادم NestJS والواجهة React معًا
docker compose up -d --build

# 4) التحقق من صحة الحاويات
docker compose ps
```
- **رابط الواجهة الأمامية (المتصفح):** `http://localhost:3000`
- **رابط الواجهة الخلفية (API):** `http://localhost:4000/api/v1` (ومعكوس أيضًا عبر `http://localhost:3000/api/v1`)
- **قاعدة البيانات PostgreSQL 17 المعزولة:** `localhost:5435` | قاعدة البيانات: `agrocommand` | المستخدم: `agrocommand`

### خيار بديل: التشغيل المحلي المباشر (أو الربط بـPostgreSQL 18 المثبّت على Windows)
```powershell
# نسخ ملف البيئة للخادم وتعديل DATABASE_URL عند استخدام PostgreSQL 18 المحلي على المنفذ 5432
Copy-Item backend\.env.example backend\.env

# 1) تثبيت الحزم وتطبيق ترحيلات Prisma والبيانات الأولية
Set-Location backend
npm.cmd install
npx.cmd prisma generate
npx.cmd prisma migrate deploy
npm.cmd run prisma:seed

# 2) تشغيل الخادم الخلفي
npm.cmd run start:dev

# 3) في نافذة PowerShell ثانية: تشغيل الواجهة الأمامية
Set-Location ..\frontend
npm.cmd install
npm.cmd run dev
```
*(إذا أردت إنشاء قاعدة بيانات `agrocommand` على خادم `PostgreSQL 18` المحلي لديك في المنفذ `5432`، نفّذ:* `psql -h localhost -p 5432 -U postgres -c "CREATE DATABASE agrocommand;"` *ثم عدّل `DATABASE_URL` في `backend\.env` بكلمة مرور `postgres` لديك).*

## 8. حسابات الاختبار والقيم الافتراضية المهيّأة (Seed Data)
تُبذر قاعدة البيانات تلقائيًا عند التشغيل (`backend/prisma/seed.ts`) بقيم افتراضية واقعية كاملة (مزرعتان معزولتان، 5 قطاعات زراعية `SQ-01` و`SQ-03` و`SQ-07` و`SQ-10` و`SQ-11`، 27 شجرة ليمون بأعمار وحالات صحية متنوعة، 10 ملاحظات ميدانية تغطي جميع أمراض أطلس الحمضيات الستة خلال آخر 7 أيام، 6 حالات زراعية عبر جميع مراحل الدورة بما فيها حالة مغلقة بسجل متابعة محفوظ، 6 مهام، 4 عمليات زراعية، تنبيهات، و3 تقارير تنفيذية).

| الدور | البريد الإلكتروني | كلمة المرور | نطاق الصلاحية |
|---|---|---|---|
| **مدير النظام (`ADMIN`)** | `admin@agrocommand.local` | `Admin@123` | جميع المزارع + إدارة المستخدمين |
| **مشرف المزرعة الشمالية** | `supervisor.north@agrocommand.local` | `Super@123` | مزرعة الليمون الشمالية فقط |
| **مالك المزرعة الشمالية** | `owner.north@agrocommand.local` | `Owner@123` | مزرعة الليمون الشمالية فقط |
| **مالك مزرعة الوادي (لاختبار العزل)** | `owner.valley@agrocommand.local` | `Owner@123` | مزرعة الوادي فقط (يُمنع من الشمالية بـ`403`) |
| **المراجع الزراعي المخوّل (`REVIEWER`)** | `reviewer.north@agrocommand.local` | `Review@123` | اعتماد التوصيات ومواد قاعدة المعرفة ومراجعة الأدلة |
| **حساب معطّل (لاختبار الرفض)** | `disabled@agrocommand.local` | `Disabled@123` | مرفوض عند الدخول بـ`401` |

## 9. تشغيل الاختبارات (How to Test)
```powershell
# 1) اختبارات الوحدات والتكامل والأمان (Jest + Supertest)
Set-Location backend
npm.cmd test
npm.cmd run test:e2e

# 2) اختبار شامل حي ضد الخادم العامل في Docker
Set-Location ..
node scripts\verify-api.mjs

# 3) اختبار بقاء السجلات بعد إعادة تشغيل حاوية الخادم
docker compose restart backend
```
كما يمكن استيراد المجموعة الجاهزة `postman/AgroCommand_SE_Course.postman_collection.json` مباشرة في **Postman**.

## 10. استراتيجية Git وGitHub Actions والنشر
- الفروع المعتمدة وفق المقرر (ص 14–16): `production` ← `dev` ← فروع الطلاب الفردية (`student/ahmed-matar`, `student/asem-sadeq`, `student/mohammed-alamoudi`, `student/ali-daifallah`, `student/safwan-alshulaif`, `student/abdulrahman-almashraei`).
- سير عمل CI/CD جاهز في `.github/workflows/ci-cd.yml` للتحقق الآلي عند كل `Pull Request` و`Push` إلى `dev` و`production`.
- **النشر السحابي (Deployment URL):** جاهز عبر `Dockerfile` و`docker-compose.yml` على أي منصة استضافة معتمدة (Render / Railway / VPS) بعد ربط المستودع على GitHub وضبط متغيرات البيئة في المنصة.
