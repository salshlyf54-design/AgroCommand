# مخطط علاقات الكيانات الشامل — AgroCommand Complete Relational ERD (Crow's Foot)

يطابق هذا المخطط ملف `backend/prisma/schema.prisma` وقاعدة البيانات `PostgreSQL 17` الفعلية بنسبة **100%** (**21 جدولًا علاقيًا** و**24 تعدادًا (Enums)** موزعة على أربعة نطاقات منطقية: الهوية والبنية المكانية والتدقيق، الفحوص والصور والحالات والتوصيات والمراجعة، المهام والعمليات والتنبيهات والتقارير والمعرفة والمساعد، وحساسات التربة والطقس ومهام الدرون).

- **الصورة عالية الدقة (`2880×2060` PNG):** [AgroCommand_ERD_Complete.png](diagrams/AgroCommand_ERD_Complete.png)
- **المخطط المتجهي القابل للتكبير (`SVG`):** [AgroCommand_ERD_Complete.svg](diagrams/AgroCommand_ERD_Complete.svg)
- **ملف Word الجاهز للتسليم والطباعة بقاموس البيانات الكامل (`Landscape A4`):** [AgroCommand_ERD_Complete.docx](AgroCommand_ERD_Complete.docx)

![مخطط علاقات الكيانات الشامل — AgroCommand Complete ERD](diagrams/AgroCommand_ERD_Complete.png)

---

## الفجوات المُصحّحة مقارنة بالمسودات السابقة
1. **إصلاح `ERD-02` (`users`):** استبدال `firebase_uid` بحقول المصادقة المحلية الآمنة `email (UK)` و`password_hash` وإضافة `system_role (ADMIN | USER)` لتمثيل مدير النظام صراحةً.
2. **إصلاح `ERD-06` (`inspections`):** إضافة `observation_text` و`symptoms[]` وقيمة `MANUAL_OBSERVATION` في `InspectionMethod` مع جعل `image_ref` اختياريًا لتمكين تسجيل ملاحظة «اصفرار الأوراق» دون صورة.
3. **إصلاح `ERD-07` (`agricultural_cases`):** ربط الحالة اختياريًا بالفحص عبر `inspection_id (FK, nullable)` وجعل `diagnosis_ref` اختياريًا (لمسار توسّع الذكاء الاصطناعي لاحقًا) مع إضافة `title` و`priority` و`source_type`.
4. **اكتمال النطاق الميداني المتقدم:** إضافة دور المراجع الزراعي `FarmRole.REVIEWER` والجداول السبعة الفعلية (`sensor_devices`، `sensor_readings`، `weather_records`، `drone_missions`، `inspection_images`، `knowledge_articles`، `chat_messages`).

---

## مخطط Mermaid المصدري الشامل (21 جدولًا)

```mermaid
erDiagram
    users ||--o{ farm_memberships : "has_memberships"
    users ||--o{ farms : "owns"
    users ||--o{ audit_logs : "performs"
    users ||--o{ inspections : "records"
    users ||--o{ inspection_images : "uploads"
    users ||--o{ agricultural_cases : "opens"
    users ||--o{ recommendations : "authors"
    users ||--o{ field_tasks : "assigned_to"
    users ||--o{ follow_up_reviews : "reviews"
    users ||--o{ farm_operations : "executes"
    users ||--o{ reports : "creates"
    users ||--o{ drone_missions : "operates"
    users |o--o{ knowledge_articles : "approves"
    users ||--o{ chat_messages : "converses"

    farms ||--o{ farm_memberships : "grants_access"
    farms ||--o{ agricultural_zones : "contains"
    farms ||--o{ trees : "scopes"
    farms ||--o{ inspections : "scopes"
    farms ||--o{ agricultural_cases : "scopes"
    farms ||--o{ alerts : "generates"
    farms ||--o{ reports : "snapshots"
    farms ||--o{ weather_records : "observes"
    farms |o--o{ audit_logs : "audits"
    farms |o--o{ chat_messages : "contextualizes"

    agricultural_zones ||--o{ trees : "hosts"
    agricultural_zones ||--o{ inspections : "located_in"
    agricultural_zones ||--o{ agricultural_cases : "located_in"
    agricultural_zones ||--o{ farm_operations : "executed_in"
    agricultural_zones ||--o{ sensor_devices : "monitored_by"
    agricultural_zones ||--o{ drone_missions : "surveyed_by"

    trees |o--o{ inspections : "observed_in"
    trees |o--o{ agricultural_cases : "subject_of"
    trees |o--o{ farm_operations : "target_of"
    trees |o--o{ inspection_images : "depicted_in"

    inspections ||--o{ inspection_images : "attaches"
    inspections |o--o{ agricultural_cases : "triggers_optional"
    inspections |o--o{ follow_up_reviews : "before_or_after"

    agricultural_cases ||--o{ recommendations : "has"
    agricultural_cases ||--o{ field_tasks : "assigns"
    agricultural_cases ||--o{ follow_up_reviews : "tracks"
    agricultural_cases |o--o{ farm_operations : "executes"
    agricultural_cases |o--o{ alerts : "notifies"
    agricultural_cases |o--o{ reports : "summarized_in"

    sensor_devices ||--o{ sensor_readings : "emits"
    drone_missions |o--o{ inspection_images : "produces"
    knowledge_articles |o--o| chat_messages : "cites_approved"

    users {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        varchar phone
        enum system_role
        enum status
    }
    farm_memberships {
        uuid id PK
        uuid user_id FK
        uuid farm_id FK
        enum role
        enum status
        timestamp start_date
        timestamp end_date
    }
    farms {
        uuid id PK
        uuid owner_id FK
        varchar name
        varchar location
        decimal area_hectares
        varchar irrigation_system
    }
    agricultural_zones {
        uuid id PK
        uuid farm_id FK
        varchar code
        varchar name
        decimal area_sqm
        varchar soil_type
    }
    trees {
        uuid id PK
        uuid farm_id FK
        uuid zone_id FK
        varchar tree_code
        varchar qr_code UK
        varchar variety
        decimal age_years
        enum health_status
    }
    audit_logs {
        uuid id PK
        uuid farm_id FK
        uuid actor_id FK
        varchar action
        varchar resource_type
        varchar resource_id
        jsonb details
    }
    inspections {
        uuid id PK
        uuid farm_id FK
        uuid zone_id FK
        uuid tree_id FK
        uuid inspector_id FK
        enum method
        text observation_text
        text_array symptoms
        enum severity_estimate
        varchar image_ref
        enum status
    }
    inspection_images {
        uuid id PK
        uuid farm_id FK
        uuid inspection_id FK
        uuid mission_id FK
        uuid tree_id FK
        uuid uploaded_by_id FK
        varchar file_url
        varchar mime_type
        int size_bytes
        enum source
        enum quality_status
    }
    agricultural_cases {
        uuid id PK
        varchar case_code UK
        uuid farm_id FK
        uuid zone_id FK
        uuid tree_id FK
        uuid inspection_id FK
        uuid created_by_id FK
        varchar title
        enum source_type
        varchar diagnosis_ref
        enum health_status
        enum priority
        enum follow_up_status
        text close_reason
    }
    recommendations {
        uuid id PK
        uuid farm_id FK
        uuid case_id FK
        uuid created_by_id FK
        text action_text
        text reason
        varchar scientific_source
        enum priority
        enum review_status
    }
    follow_up_reviews {
        uuid id PK
        uuid farm_id FK
        uuid case_id FK
        uuid reviewer_id FK
        uuid before_inspection_id FK
        uuid after_inspection_id FK
        text comparison_notes
        enum outcome
    }
    field_tasks {
        uuid id PK
        varchar task_code UK
        uuid farm_id FK
        uuid case_id FK
        uuid assignee_id FK
        uuid assigned_by_id FK
        varchar title
        timestamp due_date
        enum status
        text completion_notes
    }
    farm_operations {
        uuid id PK
        uuid farm_id FK
        uuid zone_id FK
        uuid tree_id FK
        uuid case_id FK
        uuid executor_id FK
        enum operation_type
        decimal quantity
        varchar unit
    }
    alerts {
        uuid id PK
        uuid farm_id FK
        uuid case_id FK
        uuid assigned_to_id FK
        uuid acknowledged_by_id FK
        varchar title
        enum priority
        enum status
        timestamp escalated_at
    }
    reports {
        uuid id PK
        varchar report_code UK
        int version
        uuid farm_id FK
        uuid case_id FK
        uuid created_by_id FK
        varchar title
        jsonb snapshot_json
        int shared_count
    }
    knowledge_articles {
        uuid id PK
        varchar code UK
        varchar title
        varchar topic
        varchar scientific_source
        int version
        enum approval_status
        uuid approved_by_id FK
    }
    chat_messages {
        uuid id PK
        uuid farm_id FK
        uuid user_id FK
        enum role
        text message_text
        jsonb citations_json
    }
    sensor_devices {
        uuid id PK
        uuid farm_id FK
        uuid zone_id FK
        varchar device_code UK
        enum device_type
        enum status
        int depth_cm
        int battery_pct
    }
    sensor_readings {
        uuid id PK
        uuid farm_id FK
        uuid zone_id FK
        uuid device_id FK
        decimal soil_moisture_pct
        decimal soil_temp_c
        decimal soil_ph
        decimal soil_ec_us_cm
        decimal nitrogen_ppm
        decimal phosphorus_ppm
        decimal potassium_ppm
        enum quality_flag
    }
    weather_records {
        uuid id PK
        uuid farm_id FK
        enum record_type
        decimal temp_c
        decimal humidity_pct
        decimal wind_speed_kmh
        int rain_prob_pct
    }
    drone_missions {
        uuid id PK
        varchar mission_code UK
        uuid farm_id FK
        uuid zone_id FK
        uuid operator_id FK
        int altitude_meters
        int battery_start_pct
        int gps_satellites
        boolean preflight_checked
        enum status
        int captured_images_count
    }
```

---

## قاموس الجداول الـ21 والمفاتيح والقيود والسلامة المرجعية

| # | الجدول | النطاق | PK / UK | المفاتيح الأجنبية وسياسة الحذف (`ON DELETE`) | الفهارس (`Indexes`) |
|---|---|---|---|---|---|
| 1 | `users` | الهوية (`M01`) | `id` (PK)، `email` (UK) | — (مرجع لـ17 علاقة فاعلين) | `email (UK)` |
| 2 | `farm_memberships` | الهوية (`M01`) | `id` (PK)، `(user_id, farm_id)` (UK) | `user_id`, `farm_id` (`CASCADE`) | `(farm_id, status)`، `(user_id, status)` |
| 3 | `farms` | البنية المكانية (`M03`) | `id` (PK) | `owner_id→users` (`RESTRICT`) | `(owner_id)` |
| 4 | `agricultural_zones` | البنية المكانية (`M03`) | `id` (PK)، `(farm_id, code)` (UK) | `farm_id→farms` (`CASCADE`) | `(farm_id)` |
| 5 | `trees` | الأشجار (`M04`) | `id` (PK)، `qr_code` (UK)، `(farm_id, tree_code)` (UK) | `farm_id`, `zone_id` (`CASCADE`) | `(farm_id, zone_id)` |
| 6 | `audit_logs` | التدقيق (`M01`) | `id` (PK) | `farm_id?` (`SET NULL`)، `actor_id→users` | `(farm_id, created_at)`، `(actor_id, created_at)` |
| 7 | `inspections` | الفحص (`M05`) | `id` (PK) | `farm_id`, `zone_id` (`CASCADE`)، `tree_id?` (`SET NULL`)، `inspector_id→users` | `(farm_id, captured_at)`، `(tree_id)` |
| 8 | `inspection_images` | الصور (`M05/M06`) | `id` (PK) | `farm_id`, `inspection_id` (`CASCADE`)، `mission_id?`, `tree_id?` (`SET NULL`)، `uploaded_by_id→users` | `(farm_id, inspection_id)` |
| 9 | `agricultural_cases` | الحالات (`M10/M12`) | `id` (PK)، `case_code` (UK) | `farm_id`, `zone_id` (`CASCADE`)، `tree_id?`, `inspection_id?` (`SET NULL`)، `created_by_id→users` | `(farm_id, follow_up_status)`، `(tree_id)` |
| 10 | `recommendations` | التوصيات (`M10`) | `id` (PK) | `farm_id`, `case_id` (`CASCADE`)، `created_by_id→users` | `(farm_id, case_id)` |
| 11 | `follow_up_reviews` | المراجعة (`M12`) | `id` (PK) | `farm_id`, `case_id` (`CASCADE`)، `before/after_inspection_id?` (`SET NULL`)، `reviewer_id→users` | `(farm_id, case_id)` |
| 12 | `field_tasks` | المهام (`M12`) | `id` (PK)، `task_code` (UK) | `farm_id`, `case_id` (`CASCADE`)، `assignee_id`, `assigned_by_id→users` | `(farm_id, status, due_date)`، `(case_id)` |
| 13 | `farm_operations` | العمليات (`M15`) | `id` (PK) | `farm_id`, `zone_id` (`CASCADE`)، `tree_id?`, `case_id?` (`SET NULL`)، `executor_id→users` | `(farm_id, executed_at)` |
| 14 | `alerts` | التنبيهات (`M09`) | `id` (PK) | `farm_id` (`CASCADE`)، `case_id?`, `assigned_to_id?`, `acknowledged_by_id?` (`SET NULL`) | `(farm_id, status)` |
| 15 | `reports` | التقارير (`M11`) | `id` (PK)، `report_code` (UK) | `farm_id` (`CASCADE`)، `case_id?` (`SET NULL`)، `created_by_id→users` | `(farm_id, created_at)` |
| 16 | `knowledge_articles` | المعرفة (`M10`) | `id` (PK)، `code` (UK) | `approved_by_id?→users` (`SET NULL`) | `(approval_status, topic)` |
| 17 | `chat_messages` | المساعد (`M13`) | `id` (PK) | `farm_id?` (`SET NULL`)، `user_id→users` (`CASCADE`) | `(user_id, created_at)` |
| 18 | `sensor_devices` | الحساسات (`M08`) | `id` (PK)، `device_code` (UK) | `farm_id`, `zone_id` (`CASCADE`) | `(farm_id, zone_id)` |
| 19 | `sensor_readings` | القراءات (`M08`) | `id` (PK) | `farm_id`, `zone_id`, `device_id` (`CASCADE`) | `(farm_id, zone_id, measured_at)`، `(device_id, measured_at)` |
| 20 | `weather_records` | الطقس (`M08`) | `id` (PK) | `farm_id` (`CASCADE`) | `(farm_id, record_type, observed_at)` |
| 21 | `drone_missions` | الدرون (`M05`) | `id` (PK)، `mission_code` (UK) | `farm_id`, `zone_id` (`CASCADE`)، `operator_id→users` | `(farm_id, status)` |

---

## قاموس التعدادات الـ24 في PostgreSQL (`24 Enums`)
`SystemRole` (`ADMIN`, `USER`) · `AccountStatus` (`ACTIVE`, `DISABLED`) · `FarmRole` (`OWNER`, `SUPERVISOR`, `REVIEWER`) · `MembershipStatus` (`ACTIVE`, `REVOKED`) · `HealthStatus` (`HEALTHY`, `ATTENTION`, `WARNING`, `CRITICAL`) · `InspectionMethod` (`MANUAL_OBSERVATION`, `PHONE`, `DRONE`) · `InspectionStatus` (`DRAFT`, `COMPLETED`) · `PriorityLevel` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) · `CaseSourceType` (`OBSERVATION`, `INSPECTION`, `ALERT`) · `CaseFollowUpStatus` (`OPEN`, `ASSIGNED`, `IN_PROGRESS`, `AWAITING_REINSPECT`, `CLOSED`, `REOPENED`) · `ReviewStatus` (`PENDING`, `APPROVED`, `REJECTED`) · `TaskStatus` (`PENDING`, `IN_PROGRESS`, `DONE`) · `FollowUpOutcome` (`IMPROVED`, `UNCHANGED`, `WORSENED`, `REOPENED`) · `OperationType` (`IRRIGATION`, `FERTILIZATION`, `PRUNING`, `TREATMENT`, `OTHER`) · `AlertStatus` (`UNREAD`, `ACKNOWLEDGED`, `ESCALATED`) · `SensorDeviceType` (`SOIL_MULTI`, `WEATHER_STATION`, `IRRIGATION_FLOW`) · `SensorDeviceStatus` (`ONLINE`, `OFFLINE`, `MAINTENANCE`, `DISABLED`) · `ReadingQualityFlag` (`VALID`, `STALE`, `OUTLIER`, `UNVERIFIED`) · `WeatherRecordType` (`OBSERVATION`, `FORECAST`) · `DroneMissionStatus` (`PLANNED`, `PREFLIGHT_OK`, `IN_FLIGHT`, `COMPLETED`, `ABORTED`) · `ImageSourceType` (`UPLOAD`, `DRONE_IMPORT`, `PHONE`) · `ImageQualityStatus` (`APPROVED`, `NEEDS_RETAKE`, `OUT_OF_SCOPE`) · `ArticleApprovalStatus` (`DRAFT`, `APPROVED`, `ARCHIVED`) · `ChatRole` (`USER`, `ASSISTANT`).
