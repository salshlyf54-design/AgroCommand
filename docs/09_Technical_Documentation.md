# التوثيق التقني — Technical Documentation (البند 5.5 — ص 7–8)

## 1. معمارية المشروع (Project Architecture)
يتكون المشروع من تطبيقين منفصلين تمامًا يتواصلان عبر `RESTful API` بصيغة `JSON` ومصادقة `JWT`:
- **الواجهة الأمامية (`frontend/`):** تطبيق `React 18` + `TypeScript` + `Vite` منظّم حسب الميزات (`Modular feature-based structure`)، ويُقدَّم في Docker عبر `Nginx` مع عكس طلبات `/api/*` إلى حاوية الخادم الخلفي.
- **الواجهة الخلفية (`backend/`):** تطبيق `NestJS 10` + `TypeScript` معياري يفصل المسؤوليات بين 4 طبقات (`Presentation`, `Application`, `Domain`, `Infrastructure`) دون وضع منطق الأعمال داخل الـControllers.
- **قاعدة البيانات (`PostgreSQL 17` عبر `Prisma ORM`):** تعمل داخل حاوية `agrocommand-db` مع مجلد تخزين دائم (`agrocommand_pgdata`)، وتُدار تغييراتها عبر `Prisma Migrations`.

## 2. هيكل المجلدات (Folder Structure)
```text
├── .github/workflows/ci-cd.yml       # سير عمل GitHub Actions
├── backend/                          # تطبيق NestJS المنفصل
│   ├── Dockerfile & docker-entrypoint.sh
│   ├── prisma/                       # schema.prisma + migrations/ + seed.ts
│   ├── src/
│   │   ├── common/                   # decorators, filters, guards, types
│   │   ├── infrastructure/           # prisma/, audit/
│   │   └── modules/                  # auth, users, farms, zones, trees, inspections, cases, tasks, dashboard, reports
│   └── test/                         # اختبارات E2E والتكامل والأمان
├── frontend/                         # تطبيق React المنفصل
│   ├── Dockerfile & nginx.conf
│   └── src/
│       ├── features/                 # auth, dashboard, farms, inspections, cases, tasks, reports, users
│       ├── hooks/                    # useAuth.tsx
│       ├── routes/                   # AppRouter.tsx
│       ├── services/                 # api.ts
│       ├── shared/                   # AppLayout, Modal, StatusBadge
│       ├── styles/                   # tokens.css (DESIGN_TOKENS), global.css
│       └── types/                    # domain.ts
├── docs/                             # وثائق ومخططات هندسة البرمجيات
├── postman/                          # مجموعة اختبارات Postman الجاهزة للاستيراد
├── scripts/                          # سكربت التحقق الحي verify-api.mjs
├── docker-compose.yml                # بيئة التشغيل المعزولة الكاملة
└── README.md                         # دليل التثبيت والتشغيل بأوامر PowerShell
```

## 3. الوحدات الرئيسية وهيكل الواجهات البرمجية (`API Structure — /api/v1`)

| الوحدة | نقاط النهاية (`Endpoints`) | الصلاحيات المفروضة في الخادم |
|---|---|---|
| **Health** | `GET /api/v1/health` | عام (يتحقق من اتصال `PostgreSQL`) |
| **Auth** | `POST /api/v1/auth/login`، `GET /api/v1/auth/me` | `login` عام، `me` يتطلب `JWT` وحساب `ACTIVE` |
| **Users** | `GET/POST /api/v1/users`، `GET/PATCH /api/v1/users/:id`، `PATCH /api/v1/users/:id/status`، `POST /api/v1/users/:id/memberships` | `ADMIN` فقط (`403` لغيره) |
| **Farms** | `GET/POST /api/v1/farms`، `GET/PATCH/DELETE /api/v1/farms/:id` | قراءة بالمزارع المخوّلة؛ إنشاء/تعديل/حذف لـ`ADMIN` و`OWNER` |
| **Zones** | `GET/POST /api/v1/zones`، `GET/PATCH/DELETE /api/v1/zones/:id` | معزولة حسب عضوية المزرعة (`403` لمزرعة أخرى) |
| **Trees** | `GET/POST /api/v1/trees`، `GET/PATCH/DELETE /api/v1/trees/:id` | معزولة حسب المزرعة؛ توليد `qrCode` فريد |
| **Inspections** | `GET /api/v1/inspections/symptoms-catalog`، `GET/POST/PATCH/DELETE /api/v1/inspections` | الكتابة لـ`SUPERVISOR`/`ADMIN`؛ القراءة لكل عضو مخوّل |
| **Cases** | `GET/POST/PATCH/DELETE /api/v1/cases`، `POST :id/recommendations`، `PATCH :id/recommendations/:recId/review`، `POST :id/follow-ups`، `POST :id/close`، `POST :id/reopen` | الفتح والتوصية والمتابعة لـ`SUPERVISOR`/`ADMIN`؛ الاعتماد والإغلاق للمالك والمشرف؛ عزل كامل (`403`) |
| **Tasks** | `GET/POST/PATCH/DELETE /api/v1/tasks`، `GET /api/v1/tasks/operations/list`، `POST /api/v1/tasks/operations` | الإسناد والتحديث لـ`SUPERVISOR`/`ADMIN`؛ القراءة للمالك والمشرف |
| **Dashboard** | `GET /api/v1/dashboard/summary?farmId=...` | حساب مباشر من `PostgreSQL` للمزارع المخوّلة فقط |
| **Reports & Alerts** | `GET/POST /api/v1/reports`، `GET /api/v1/reports/:id`، `GET /api/v1/reports/alerts/list`، `PATCH /api/v1/reports/alerts/:id/acknowledge` | معزولة حسب المزرعة؛ لقطة تقرير ثابتة من قاعدة البيانات |

## 4. المصادقة والصلاحيات (Authentication & Authorization)
- **تشفير كلمات المرور:** `bcryptjs.hash(password, 10)` قبل الحفظ؛ لا يُرجَع `passwordHash` في أي استجابة API.
- **JWT:** يُوقَّع الرمز باستخدام `JWT_SECRET` من متغيرات البيئة ويُفحص في كل طلب عبر `JwtStrategy` الذي يعيد قراءة حالة الحساب من قاعدة البيانات لرفض الحساب المعطّل فورًا (`401`).
- **عزل المزارع في الخادم:** يقوم `FarmAccessService.assertFarmAccess` بالتحقق من عضوية المستخدم الفعّالة (`ACTIVE`) والدور المطلوب داخل كل خدمة، ويُعيد `403 Forbidden` لأي طلب خارج المزارع المخوّلة.
- **معالجة الأخطاء الموحدة:** يلتقط `AllExceptionsFilter` أخطاء `HttpException` وأخطاء `Prisma` (`P2002 -> 409`, `P2025 -> 404`, `P2003/P2023 -> 400`) ويعيد استجابة عربية منظمة دون تسريب تفاصيل التنفيذ.

## 5. التثبيت والتشغيل والاختبار
انظر ملف `README.md` لأوامر PowerShell التفصيلية لتشغيل النظام عبر `Docker Compose` أو محليًا، وتشغيل اختبارات الوحدات (`npm test`) والتكامل (`npm run test:e2e`) والسكربت الحي (`node scripts/verify-api.mjs`).
