# مخطط حالات الاستخدام المعياري الشامل — AgroCommand Complete UML 2.5 Use Case Diagram

يطابق هذا المخطط المعياري وثيقة متطلبات البرمجيات الكاملة (**[AgroCommand SRS v2.0](02_SRS.md)** و**[AgroCommand_SRS_Complete_AR.docx](AgroCommand_SRS_Complete_AR.docx)**) والنظام المُنفّذ فعليًا في Docker (`React` + `NestJS` + `PostgreSQL` + `Prisma` + `JWT`).

## 1. ملفات المخطط المعياري الجاهزة للعرض والطباعة
- **صورة عالية الدقة (`2280×1560` PNG):** [`docs/diagrams/AgroCommand_UseCase_Diagram.png`](diagrams/AgroCommand_UseCase_Diagram.png)
- **رسم متجهي معياري (`SVG` قابل للتكبير دون فقدان جودة):** [`docs/diagrams/AgroCommand_UseCase_Diagram.svg`](diagrams/AgroCommand_UseCase_Diagram.svg)
- **ملف Word أفقي جاهز للتسليم والطباعة (`Landscape A4` + دليل الممثلين والعلاقات):** [`docs/AgroCommand_UseCase_Diagram.docx`](AgroCommand_UseCase_Diagram.docx)

![مخطط حالات الاستخدام الشامل لنظام AgroCommand](diagrams/AgroCommand_UseCase_Diagram.png)

---

## 2. الممثلون (Actors) ووراثة الدور (Generalization)

| الممثل (Actor) | التصنيف UML | حالات الاستخدام المباشرة | قاعدة التحقق في الخادم |
|---|---|---|---|
| **المستخدم المصادق عليه (`Authenticated User`)** | ممثل معمّم (`«abstract»`) | `UC-01`، `UC-08`، `UC-14` | يمثّل القاسم المشترك لجميع الأدوار الأربعة بعد اجتياز مصادقة `JWT`. |
| **مدير النظام (`System Admin`)** | ممثل أساسي (يرث من المعمّم) | `UC-02`، `UC-03` + إشراف شامل وسجل التدقيق | `SystemRole = ADMIN` عبر `SystemRolesGuard`. |
| **مالك المزرعة (`Farm Owner`)** | ممثل أساسي (يرث من المعمّم) | `UC-03`، `FR-12`، `UC-07`، `UC-12`، `UC-13` | عضوية `OWNER` نشطة عبر `FarmAccessService` (`403` لغير مزارعه). |
| **المشرف الزراعي (`Farm Supervisor`)** | ممثل أساسي (يرث من المعمّم) | `UC-03`..`UC-07`، `UC-10`، `UC-11` | عضوية `SUPERVISOR` نشطة لإدارة الميدان والحساسات والدرون. |
| **المراجع الزراعي المخوّل (`Agronomy Reviewer`)** | ممثل أساسي (يرث من المعمّم) | `FR-12`، `UC-07`، `FR-23` | عضوية `REVIEWER` نشطة لمراجعة واعتماد التوصيات والمعرفة دون حذف الأصل. |
| **حساسات التربة والطقس (`ESP32 / RS485`)** | ممثل خارجي (`«device»`) | `UC-10` (`POST /api/v1/device-readings`) | استقبال قراءات الرطوبة والحرارة و`pH` و`EC` و`NPK` مع تقييم الجودة. |
| **منظومة المسح بالدرون (`Drone Survey Kit`)** | ممثل خارجي (`«system»`) | `UC-11`، `FR-09` (فحص الجاهزية) | فحص الجاهزية الإلزامي قبل الإقلاع وتوثيق المسح الجوي. |

---

## 3. مخطط Mermaid المكافئ (للعرض المباشر على GitHub)

```mermaid
flowchart LR
    BaseUser["«abstract»\nالمستخدم المصادق عليه"]
    Admin["مدير النظام\n(Admin)"]
    Owner["مالك المزرعة\n(Owner)"]
    Supervisor["المشرف الزراعي\n(Supervisor)"]
    Reviewer["المراجع الزراعي\n(Reviewer)"]
    IoT["«device»\nحساسات التربة والطقس"]
    DroneSys["«system»\nمنظومة الدرون"]

    Admin --|> BaseUser
    Owner --|> BaseUser
    Supervisor --|> BaseUser
    Reviewer --|> BaseUser

    subgraph AgroCommand["حدود النظام: منصة الويب AgroCommand (REST API / JWT / PostgreSQL)"]
        subgraph P1["1. المصادقة والهوية المكانية"]
            UC01(["UC-01: تسجيل الدخول بـJWT"])
            UC02(["UC-02: إدارة المستخدمين والعضويات"])
            UC03(["UC-03: إدارة المزارع والقطاعات والأشجار وQR"])
        end

        subgraph P2["2. الفحوص والحالات والمهام والمتابعة"]
            UC04(["UC-04: تسجيل ملاحظة «اصفرار الأوراق» بدون صورة/AI"])
            FR08(["FR-08: رفع صورة فعلية وفحص جودتها"])
            UC05(["UC-05: فتح حالة وتوثيق توصية بالمصدر"])
            FR12(["FR-12: مراجعة واعتماد/رفض التوصية"])
            UC06(["UC-06: إسناد وتنفيذ مهام المتابعة والعمليات"])
            UC07(["UC-07: مراجعة قبل/بعد وإغلاق/إعادة فتح الحالة"])
        end

        subgraph P3["3. اللوحة والتقارير والتنبيهات والمساعد"]
            UC08(["UC-08: اللوحة الحية وتحليل القطعة والتجمع المكاني"])
            UC12(["UC-12: إصدار التقارير وتصدير PDF/CSV ومشاركتها"])
            UC13(["UC-13: إقرار وتصعيد التنبيهات الذكية"])
            UC14(["UC-14: استشارة المساعد الزراعي العربي الموثّق"])
            FR23(["FR-23: إدارة واعتماد قاعدة المعرفة الزراعية"])
        end

        subgraph P4["4. الحساسات والدرون والأمان"]
            UC09(["UC-09: التحقق من الصلاحيات وعزل المزارع 401/403"])
            AUD(["Audit: تسجيل الحدث في سجل التدقيق"])
            UC10(["UC-10: قراءات التربة والطقس وإرشاد الري FAO 56"])
            UC11(["UC-11: تخطيط وبدء وإكمال مهمة طيران بالدرون"])
            FR09(["FR-09: فحص جاهزية الإقلاع الإلزامي للدرون"])
        end
    end

    BaseUser --- UC01
    BaseUser --- UC08
    BaseUser --- UC14

    Admin --- UC02
    Admin --- UC03
    Owner --- UC03
    Owner --- FR12
    Owner --- UC07
    Owner --- UC12
    Owner --- UC13
    Supervisor --- UC04
    Supervisor --- UC05
    Supervisor --- UC06
    Supervisor --- UC07
    Supervisor --- UC10
    Supervisor --- UC11
    Reviewer --- FR12
    Reviewer --- UC07
    Reviewer --- FR23

    IoT --- UC10
    DroneSys --- UC11

    UC02 -. "«include»" .-> UC09
    UC03 -. "«include»" .-> UC09
    UC09 -. "«include»" .-> AUD
    FR08 -. "«extend»" .-> UC04
    UC05 -. "«extend»" .-> UC04
    FR12 -. "«extend»" .-> UC05
    UC14 -. "«include»" .-> FR23
    UC11 -. "«include»" .-> FR09
    UC11 -. "«extend»" .-> FR08
```

---

## 4. جدول ربط حالات الاستخدام الـ14 بنقاط النهاية البرمجية (`REST API`)

| حالة الاستخدام | الجهات الفاعلة | العلاقة المعيارية الأبرز | المسارات البرمجية المنفّذة (`/api/v1`) |
|---|---|---|---|
| **UC-01** | المستخدم المصادق عليه (الكل) | نقطة الدخول الإلزامية (`JWT`) | `POST /auth/login` · `GET /auth/me` |
| **UC-02** | مدير النظام (`ADMIN`) | `«include»` ← `UC-09`, `Audit` | `GET/POST /users` · `PATCH /users/:id` · `POST /users/:id/memberships` |
| **UC-03** | المدير، المالك، المشرف | `«include»` ← `UC-09` | `CRUD /farms` · `CRUD /zones` · `CRUD /trees` (+ بطاقة `QR`) |
| **UC-04** | المشرف، المدير | `«extend»` ← `FR-08` (رفع صورة اختياري) | `GET/POST /inspections` · `POST /inspections/:id/images` |
| **UC-05** | المشرف، المالك، المراجع، المدير | `«extend»` ← `UC-04` و`FR-12` (اعتماد) | `GET/POST /cases` · `POST /cases/:id/recommendations` · `PATCH .../review` |
| **UC-06** | المشرف، المدير | تحديث تلقائي لحالة الحالة | `GET/POST/PATCH /tasks` · `GET/POST /tasks/operations` |
| **UC-07** | المشرف، المراجع، المالك، المدير | حفظ التاريخ وتحديث عدّاد اللوحة | `POST /cases/:id/follow-ups` · `/close` · `/reopen` |
| **UC-08** | المستخدم المصادق عليه (الكل) | يشمل التجمع المكاني `FR-40` وأولويات `FR-36` | `GET /dashboard/summary` · `GET /zones/:id` |
| **UC-09** | جميع العمليات المحمية | `«include»` ← `Audit` | `JwtAuthGuard` · `SystemRolesGuard` · `FarmAccessService` (`401`/`403`) |
| **UC-10** | المشرف، المالك، المدير + `حساسات التربة` | تنبيه تلقائي عند الخطر/الشذوذ | `GET /sensors/overview` · `POST /device-readings` · `POST /sensors/weather` |
| **UC-11** | المشرف، المالك، المدير + `منظومة الدرون` | `«include»` ← `FR-09` · `«extend»` ← `FR-08` | `GET/POST /drones/missions` · `/preflight` · `/start` · `/complete` · `/abort` |
| **UC-12** | المالك، المشرف، المدير | لقطات ثابتة + سجل مشاركة | `GET/POST /reports` · `GET /reports/:id/export/csv` · `POST /reports/:id/share` |
| **UC-13** | المالك، المشرف، المراجع، المدير | `«include»` ← `Audit` | `GET /reports/alerts/list` · `PATCH .../acknowledge` · `/escalate` |
| **UC-14** | المستخدم المصادق عليه + المراجع/المدير | `«include»` ← `FR-23` (المعرفة المعتمدة) | `POST /chat/messages` · `GET/POST /assistant/knowledge` · `PATCH .../approval` |
