# مخطط حالات الاستخدام المحدّث — Use Case Diagram (نسخة المقرر)

يعكس هذا المخطط حالات الاستخدام المنفّذة فعليًا في نسخة مقرر هندسة البرمجيات بعد تصحيح تعارضات المخططات السابقة (إزالة الاعتماد الإلزامي على `Firebase Auth`، إضافة تسجيل الملاحظة النصية دون صورة/AI، ربط `مالك المزرعة` بمتابعة الحالات والتوصيات، وحصر الأدوار بـ`مدير النظام` و`المشرف الزراعي` و`مالك المزرعة`).

```mermaid
flowchart LR
    Admin["مدير النظام\n(System Admin)"]
    Supervisor["المشرف الزراعي\n(Supervisor)"]
    Owner["مالك المزرعة\n(Farm Owner)"]

    subgraph AgroCommand["نظام الويب AgroCommand — Web MVP (REST + JWT + PostgreSQL)"]
        UC1(["UC-01: تسجيل الدخول بـJWT وعرض الملف"])
        UC2(["UC-02: إدارة المستخدمين وتفعيل/تعطيل الحسابات"])
        UC3(["UC-03: إدارة عضويات المزارع وعزل الصلاحيات"])
        UC4(["UC-04: إدارة المزارع (CRUD)"])
        UC5(["UC-05: إدارة المناطق الزراعية وأشجار الليمون (QR)"])
        UC6(["UC-06: تسجيل ملاحظة نصية / فحص على شجرة"])
        UC7(["UC-07: فتح حالة زراعية من ملاحظة وتوثيق توصية"])
        UC8(["UC-08: إسناد وتحديث مهام المتابعة والعمليات الزراعية"])
        UC9(["UC-09: مراجعة المتابعة قبل/بعد وإغلاق/إعادة فتح الحالة"])
        UC10(["UC-10: استعراض لوحة التحكم الحية وتقارير المزرعة والتنبيهات"])
        UC11(["UC-11: اعتماد/رفض التوصيات والإقرار بالتنبيهات"])
        UC12(["UC-12: تسجيل الأحداث الحساسة في سجل التدقيق"])
    end

    Admin --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC10

    Supervisor --> UC1
    Supervisor --> UC5
    Supervisor --> UC6
    Supervisor --> UC7
    Supervisor --> UC8
    Supervisor --> UC9
    Supervisor --> UC10

    Owner --> UC1
    Owner --> UC4
    Owner --> UC5
    Owner --> UC9
    Owner --> UC10
    Owner --> UC11

    UC1 -. "<<include>>" .-> UC12
    UC2 -. "<<include>>" .-> UC12
    UC3 -. "<<include>>" .-> UC12
    UC6 -. "<<extend>> فتح حالة" .-> UC7
    UC7 -. "<<include>> إنشاء تنبيه" .-> UC10
    UC7 -. "<<include>>" .-> UC12
    UC9 -. "<<include>>" .-> UC12
```

## جدول ربط حالات الاستخدام بنقاط النهاية المنفّذة
| حالة الاستخدام | الجهات الفاعلة | المسارات البرمجية المنفّذة (`REST API`) |
|---|---|---|
| `UC-01` | المدير، المشرف، المالك | `POST /api/v1/auth/login`، `GET /api/v1/auth/me` |
| `UC-02` و`UC-03` | المدير (`ADMIN`) | `GET/POST/PATCH /api/v1/users`، `PATCH /api/v1/users/:id/status`، `POST /api/v1/users/:id/memberships` |
| `UC-04` | المدير، المالك | `GET/POST/PATCH/DELETE /api/v1/farms` |
| `UC-05` | المدير، المالك، المشرف | `GET/POST/PATCH/DELETE /api/v1/zones` و`/api/v1/trees` |
| `UC-06` | المشرف، المدير | `GET/POST/PATCH/DELETE /api/v1/inspections`، `GET /api/v1/inspections/symptoms-catalog` |
| `UC-07` و`UC-11` | المشرف، المالك، المدير | `GET/POST/PATCH /api/v1/cases`، `POST /api/v1/cases/:id/recommendations`، `PATCH .../review` |
| `UC-08` | المشرف، المدير | `GET/POST/PATCH/DELETE /api/v1/tasks`، `GET/POST /api/v1/tasks/operations` |
| `UC-09` | المشرف، المالك، المدير | `POST /api/v1/cases/:id/follow-ups`، `POST /api/v1/cases/:id/close`، `POST /api/v1/cases/:id/reopen` |
| `UC-10` و`UC-12` | المدير، المشرف، المالك | `GET /api/v1/dashboard/summary`، `GET/POST /api/v1/reports`، `GET/PATCH /api/v1/reports/alerts/...` |
