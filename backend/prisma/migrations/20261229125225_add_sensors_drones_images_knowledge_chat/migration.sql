-- CreateEnum
CREATE TYPE "SensorDeviceType" AS ENUM ('SOIL_MULTI', 'WEATHER_STATION', 'IRRIGATION_FLOW');

-- CreateEnum
CREATE TYPE "SensorDeviceStatus" AS ENUM ('ONLINE', 'OFFLINE', 'MAINTENANCE', 'DISABLED');

-- CreateEnum
CREATE TYPE "ReadingQualityFlag" AS ENUM ('VALID', 'STALE', 'OUTLIER', 'UNVERIFIED');

-- CreateEnum
CREATE TYPE "WeatherRecordType" AS ENUM ('OBSERVATION', 'FORECAST');

-- CreateEnum
CREATE TYPE "DroneMissionStatus" AS ENUM ('PLANNED', 'PREFLIGHT_OK', 'IN_FLIGHT', 'COMPLETED', 'ABORTED');

-- CreateEnum
CREATE TYPE "ImageSourceType" AS ENUM ('UPLOAD', 'DRONE_IMPORT', 'PHONE');

-- CreateEnum
CREATE TYPE "ImageQualityStatus" AS ENUM ('APPROVED', 'NEEDS_RETAKE', 'OUT_OF_SCOPE');

-- CreateEnum
CREATE TYPE "ArticleApprovalStatus" AS ENUM ('DRAFT', 'APPROVED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ChatRole" AS ENUM ('USER', 'ASSISTANT');

-- AlterEnum
ALTER TYPE "FarmRole" ADD VALUE 'REVIEWER';

-- AlterTable
ALTER TABLE "alerts" ADD COLUMN     "assigned_to_id" UUID,
ADD COLUMN     "escalated_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "reports" ADD COLUMN     "last_shared_at" TIMESTAMP(3),
ADD COLUMN     "shared_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "sensor_devices" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "device_code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "device_type" "SensorDeviceType" NOT NULL DEFAULT 'SOIL_MULTI',
    "model_name" VARCHAR(120),
    "protocol" VARCHAR(80) DEFAULT 'RS485/Modbus-ESP32',
    "depth_cm" INTEGER,
    "battery_pct" INTEGER DEFAULT 94,
    "status" "SensorDeviceStatus" NOT NULL DEFAULT 'ONLINE',
    "calibration_date" TIMESTAMP(3),
    "last_seen_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sensor_devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sensor_readings" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "device_id" UUID NOT NULL,
    "soil_moisture_pct" DECIMAL(5,2),
    "soil_temp_c" DECIMAL(5,2),
    "soil_ph" DECIMAL(4,2),
    "soil_ec_us_cm" DECIMAL(8,2),
    "nitrogen_ppm" DECIMAL(7,2),
    "phosphorus_ppm" DECIMAL(7,2),
    "potassium_ppm" DECIMAL(7,2),
    "air_temp_c" DECIMAL(5,2),
    "air_humidity_pct" DECIMAL(5,2),
    "quality_flag" "ReadingQualityFlag" NOT NULL DEFAULT 'VALID',
    "notes" TEXT,
    "measured_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sensor_readings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weather_records" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "record_type" "WeatherRecordType" NOT NULL DEFAULT 'OBSERVATION',
    "source" VARCHAR(120) NOT NULL DEFAULT 'محطة طقس المزرعة / الأرصاد',
    "temp_c" DECIMAL(5,2) NOT NULL,
    "humidity_pct" DECIMAL(5,2) NOT NULL,
    "wind_speed_kmh" DECIMAL(5,2),
    "rain_prob_pct" INTEGER DEFAULT 0,
    "rain_mm" DECIMAL(6,2) DEFAULT 0,
    "condition_text" VARCHAR(100) NOT NULL,
    "observed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_until" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "weather_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drone_missions" (
    "id" UUID NOT NULL,
    "mission_code" VARCHAR(32) NOT NULL,
    "farm_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "operator_id" UUID NOT NULL,
    "drone_model" VARCHAR(120) NOT NULL DEFAULT 'DJI Mavic 3 Multispectral',
    "mission_title" VARCHAR(200) NOT NULL,
    "objective" TEXT,
    "altitude_meters" INTEGER NOT NULL DEFAULT 25,
    "battery_start_pct" INTEGER NOT NULL DEFAULT 92,
    "gps_satellites" INTEGER NOT NULL DEFAULT 14,
    "wind_ok" BOOLEAN NOT NULL DEFAULT true,
    "preflight_checked" BOOLEAN NOT NULL DEFAULT false,
    "status" "DroneMissionStatus" NOT NULL DEFAULT 'PLANNED',
    "progress_percent" INTEGER NOT NULL DEFAULT 0,
    "captured_images_count" INTEGER NOT NULL DEFAULT 0,
    "scheduled_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drone_missions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspection_images" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "inspection_id" UUID NOT NULL,
    "mission_id" UUID,
    "tree_id" UUID,
    "uploaded_by_id" UUID NOT NULL,
    "file_url" VARCHAR(512) NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(80) NOT NULL,
    "size_bytes" INTEGER NOT NULL DEFAULT 0,
    "source" "ImageSourceType" NOT NULL DEFAULT 'UPLOAD',
    "quality_status" "ImageQualityStatus" NOT NULL DEFAULT 'APPROVED',
    "quality_notes" TEXT,
    "captured_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inspection_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knowledge_articles" (
    "id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "topic" VARCHAR(100) NOT NULL,
    "crop" VARCHAR(100) NOT NULL DEFAULT 'الليمون والحمضيات',
    "summary" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "scientific_source" VARCHAR(255) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "approval_status" "ArticleApprovalStatus" NOT NULL DEFAULT 'APPROVED',
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "image_url" VARCHAR(512),
    "approved_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" UUID NOT NULL,
    "farm_id" UUID,
    "user_id" UUID NOT NULL,
    "role" "ChatRole" NOT NULL,
    "message_text" TEXT NOT NULL,
    "citations_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sensor_devices_device_code_key" ON "sensor_devices"("device_code");

-- CreateIndex
CREATE INDEX "sensor_devices_farm_id_zone_id_idx" ON "sensor_devices"("farm_id", "zone_id");

-- CreateIndex
CREATE INDEX "sensor_readings_farm_id_zone_id_measured_at_idx" ON "sensor_readings"("farm_id", "zone_id", "measured_at");

-- CreateIndex
CREATE INDEX "sensor_readings_device_id_measured_at_idx" ON "sensor_readings"("device_id", "measured_at");

-- CreateIndex
CREATE INDEX "weather_records_farm_id_record_type_observed_at_idx" ON "weather_records"("farm_id", "record_type", "observed_at");

-- CreateIndex
CREATE UNIQUE INDEX "drone_missions_mission_code_key" ON "drone_missions"("mission_code");

-- CreateIndex
CREATE INDEX "drone_missions_farm_id_status_idx" ON "drone_missions"("farm_id", "status");

-- CreateIndex
CREATE INDEX "inspection_images_farm_id_inspection_id_idx" ON "inspection_images"("farm_id", "inspection_id");

-- CreateIndex
CREATE UNIQUE INDEX "knowledge_articles_code_key" ON "knowledge_articles"("code");

-- CreateIndex
CREATE INDEX "knowledge_articles_approval_status_topic_idx" ON "knowledge_articles"("approval_status", "topic");

-- CreateIndex
CREATE INDEX "chat_messages_user_id_created_at_idx" ON "chat_messages"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_devices" ADD CONSTRAINT "sensor_devices_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_devices" ADD CONSTRAINT "sensor_devices_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "agricultural_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_readings" ADD CONSTRAINT "sensor_readings_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_readings" ADD CONSTRAINT "sensor_readings_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "agricultural_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_readings" ADD CONSTRAINT "sensor_readings_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "sensor_devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weather_records" ADD CONSTRAINT "weather_records_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_missions" ADD CONSTRAINT "drone_missions_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_missions" ADD CONSTRAINT "drone_missions_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "agricultural_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drone_missions" ADD CONSTRAINT "drone_missions_operator_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspection_images" ADD CONSTRAINT "inspection_images_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspection_images" ADD CONSTRAINT "inspection_images_inspection_id_fkey" FOREIGN KEY ("inspection_id") REFERENCES "inspections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspection_images" ADD CONSTRAINT "inspection_images_mission_id_fkey" FOREIGN KEY ("mission_id") REFERENCES "drone_missions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspection_images" ADD CONSTRAINT "inspection_images_tree_id_fkey" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspection_images" ADD CONSTRAINT "inspection_images_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knowledge_articles" ADD CONSTRAINT "knowledge_articles_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
