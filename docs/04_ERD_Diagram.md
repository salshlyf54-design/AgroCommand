# مخطط علاقات الكيانات المحدّث — ERD (نسخة المقرر المطابقة لـPrisma)

يطابق هذا المخطط ملف `backend/prisma/schema.prisma` بالكامل (**20 كيانًا علاقيًا** في `PostgreSQL` — تشمل النواة التشغيلية الـ13 + 7 كيانات للتكامل الميداني: `sensor_devices` و`sensor_readings` و`weather_records` و`drone_missions` و`inspection_images` و`knowledge_articles` و`chat_messages` مع دور المراجع الزراعي `REVIEWER`)، ويعالج الفجوات الثلاث الحرجة التي رُصدت في المسودات السابقة:
1. **إصلاح `ERD-02` (`users`):** استبدال `firebase_uid` بحقول المصادقة المحلية `email (UK)` و`password_hash` وإضافة `system_role (ADMIN|USER)` لتمثيل مدير النظام صراحةً.
2. **إصلاح `ERD-06` (`inspections`):** إضافة `observation_text` و`symptoms[]` وقيمة `MANUAL_OBSERVATION` في `method` لتمكين تسجيل ملاحظة نصية على شجرة دون صورة.
3. **إصلاح `ERD-07` (`agricultural_cases`):** ربط الحالة بـ`inspection_id (FK, nullable)` وجعل `diagnosis_ref` اختياريًا (لمسار توسّع الذكاء الاصطناعي لاحقًا) مع إضافة `title` و`priority` و`source_type`.

```mermaid
erDiagram
    users ||--o{ farm_memberships : "has_memberships"
    users ||--o{ farms : "owns"
    users ||--o{ inspections : "records"
    users ||--o{ agricultural_cases : "opens"
    users ||--o{ field_tasks : "assigned_to"
    users ||--o{ follow_up_reviews : "reviews"
    users ||--o{ audit_logs : "performs"

    farms ||--o{ farm_memberships : "grants_access"
    farms ||--o{ agricultural_zones : "contains"
    farms ||--o{ trees : "contains"
    farms ||--o{ inspections : "scopes"
    farms ||--o{ agricultural_cases : "scopes"
    farms ||--o{ alerts : "generates"
    farms ||--o{ reports : "snapshots"

    agricultural_zones ||--o{ trees : "hosts"
    agricultural_zones ||--o{ inspections : "located_in"
    agricultural_zones ||--o{ agricultural_cases : "located_in"
    agricultural_zones ||--o{ sensor_devices : "monitored_by"
    agricultural_zones ||--o{ drone_missions : "surveyed_by"

    sensor_devices ||--o{ sensor_readings : "emits"
    farms ||--o{ weather_records : "observes"
    inspections ||--o{ inspection_images : "attaches"
    drone_missions ||--o{ inspection_images : "produces"
    users ||--o{ knowledge_articles : "approves"
    users ||--o{ chat_messages : "converses"

    trees ||--o{ inspections : "observed_in"
    trees ||--o{ agricultural_cases : "subject_of"
    trees ||--o{ farm_operations : "target_of"

    inspections ||--o{ agricultural_cases : "triggers_optional"
    agricultural_cases ||--o{ recommendations : "has"
    agricultural_cases ||--o{ field_tasks : "assigns"
    agricultural_cases ||--o{ follow_up_reviews : "tracks"
    agricultural_cases ||--o{ farm_operations : "executes"
    agricultural_cases ||--o{ alerts : "notifies"
    agricultural_cases ||--o{ reports : "summarized_in"

    users {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        enum system_role
        enum status
    }
    farm_memberships {
        uuid id PK
        uuid user_id FK
        uuid farm_id FK
        enum role
        enum status
    }
    farms {
        uuid id PK
        uuid owner_id FK
        varchar name
        varchar location
        decimal area_hectares
    }
    agricultural_zones {
        uuid id PK
        uuid farm_id FK
        varchar code
        varchar name
        decimal area_sqm
    }
    trees {
        uuid id PK
        uuid farm_id FK
        uuid zone_id FK
        varchar tree_code
        varchar qr_code UK
        enum health_status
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
    }
    agricultural_cases {
        uuid id PK
        varchar case_code UK
        uuid farm_id FK
        uuid zone_id FK
        uuid tree_id FK
        uuid inspection_id FK
        varchar title
        varchar diagnosis_ref
        enum priority
        enum follow_up_status
        text close_reason
    }
    recommendations {
        uuid id PK
        uuid farm_id FK
        uuid case_id FK
        text action_text
        text reason
        varchar scientific_source
        enum review_status
    }
    field_tasks {
        uuid id PK
        varchar task_code UK
        uuid farm_id FK
        uuid case_id FK
        uuid assignee_id FK
        varchar title
        timestamp due_date
        enum status
        text completion_notes
    }
    follow_up_reviews {
        uuid id PK
        uuid farm_id FK
        uuid case_id FK
        uuid reviewer_id FK
        text comparison_notes
        enum outcome
    }
    farm_operations {
        uuid id PK
        uuid farm_id FK
        uuid zone_id FK
        uuid tree_id FK
        uuid case_id FK
        enum operation_type
        decimal quantity
    }
    alerts {
        uuid id PK
        uuid farm_id FK
        uuid case_id FK
        varchar title
        enum priority
        enum status
    }
    reports {
        uuid id PK
        varchar report_code UK
        uuid farm_id FK
        uuid case_id FK
        varchar title
        jsonb snapshot_json
    }
    audit_logs {
        uuid id PK
        uuid farm_id FK
        uuid actor_id FK
        varchar action
        varchar resource_type
    }
    sensor_devices {
        uuid id PK
        uuid farm_id FK
        uuid zone_id FK
        varchar device_code UK
        enum device_type
        enum status
        int depth_cm
    }
    sensor_readings {
        uuid id PK
        uuid farm_id FK
        uuid zone_id FK
        uuid device_id FK
        decimal soil_moisture_pct
        decimal soil_ph
        decimal soil_temp_c
        decimal soil_ec_us_cm
        enum quality_flag
    }
    weather_records {
        uuid id PK
        uuid farm_id FK
        enum record_type
        decimal temp_c
        decimal humidity_pct
        int rain_prob_pct
    }
    drone_missions {
        uuid id PK
        varchar mission_code UK
        uuid farm_id FK
        uuid zone_id FK
        uuid operator_id FK
        boolean preflight_checked
        enum status
        int captured_images_count
    }
    inspection_images {
        uuid id PK
        uuid farm_id FK
        uuid inspection_id FK
        uuid mission_id FK
        varchar file_url
        enum quality_status
    }
    knowledge_articles {
        uuid id PK
        varchar code UK
        varchar title
        varchar scientific_source
        int version
        enum approval_status
    }
    chat_messages {
        uuid id PK
        uuid farm_id FK
        uuid user_id FK
        enum role
        text message_text
        jsonb citations_json
    }
```

## القيود الأساسية والمفاتيح المطبّقة في PostgreSQL
- مفاتيح أساسية `UUID` لجميع الكيانات مع فهارس على `farm_id` لتسريع استعلامات العزل.
- تفرد `users.email`، `trees.qr_code`، `agricultural_cases.case_code`، `field_tasks.task_code`، `reports.report_code`.
- تفرد مركّب `@@unique([userId, farmId])` في `farm_memberships`، و`@@unique([farmId, code])` في `agricultural_zones`، و`@@unique([farmId, treeCode])` في `trees`.
- سلامة مرجعية (`ON DELETE CASCADE` للسجلات التابعة للمزرعة و`ON DELETE SET NULL` للمراجع الاختيارية لحفظ التاريخ).
