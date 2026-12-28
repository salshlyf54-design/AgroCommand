-- CreateEnum
CREATE TYPE "SystemRole" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'DISABLED');

-- CreateEnum
CREATE TYPE "FarmRole" AS ENUM ('OWNER', 'SUPERVISOR');

-- CreateEnum
CREATE TYPE "MembershipStatus" AS ENUM ('ACTIVE', 'REVOKED');

-- CreateEnum
CREATE TYPE "HealthStatus" AS ENUM ('HEALTHY', 'ATTENTION', 'WARNING', 'CRITICAL');

-- CreateEnum
CREATE TYPE "InspectionMethod" AS ENUM ('MANUAL_OBSERVATION', 'PHONE', 'DRONE');

-- CreateEnum
CREATE TYPE "InspectionStatus" AS ENUM ('DRAFT', 'COMPLETED');

-- CreateEnum
CREATE TYPE "PriorityLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "CaseSourceType" AS ENUM ('OBSERVATION', 'INSPECTION', 'ALERT');

-- CreateEnum
CREATE TYPE "CaseFollowUpStatus" AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_REINSPECT', 'CLOSED', 'REOPENED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'DONE');

-- CreateEnum
CREATE TYPE "FollowUpOutcome" AS ENUM ('IMPROVED', 'UNCHANGED', 'WORSENED', 'REOPENED');

-- CreateEnum
CREATE TYPE "OperationType" AS ENUM ('IRRIGATION', 'FERTILIZATION', 'PRUNING', 'TREATMENT', 'OTHER');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('UNREAD', 'ACKNOWLEDGED', 'ESCALATED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "phone" VARCHAR(40),
    "system_role" "SystemRole" NOT NULL DEFAULT 'USER',
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "farm_memberships" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "role" "FarmRole" NOT NULL,
    "status" "MembershipStatus" NOT NULL DEFAULT 'ACTIVE',
    "start_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "end_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "farm_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "farms" (
    "id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "location" VARCHAR(255) NOT NULL,
    "area_hectares" DECIMAL(10,2),
    "irrigation_system" VARCHAR(100),
    "notes" TEXT,
    "owner_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "farms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agricultural_zones" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "area_sqm" DECIMAL(12,2),
    "soil_type" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agricultural_zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trees" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "tree_code" VARCHAR(64) NOT NULL,
    "qr_code" VARCHAR(128) NOT NULL,
    "row_label" VARCHAR(64),
    "position_in_row" VARCHAR(64),
    "variety" VARCHAR(100),
    "age_years" DECIMAL(4,1),
    "growth_stage" VARCHAR(64),
    "health_status" "HealthStatus" NOT NULL DEFAULT 'HEALTHY',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspections" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "tree_id" UUID,
    "inspector_id" UUID NOT NULL,
    "method" "InspectionMethod" NOT NULL DEFAULT 'MANUAL_OBSERVATION',
    "observation_text" TEXT NOT NULL,
    "symptoms" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "severity_estimate" "PriorityLevel",
    "image_ref" VARCHAR(512),
    "captured_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "InspectionStatus" NOT NULL DEFAULT 'COMPLETED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inspections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agricultural_cases" (
    "id" UUID NOT NULL,
    "case_code" VARCHAR(32) NOT NULL,
    "farm_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "tree_id" UUID,
    "inspection_id" UUID,
    "created_by_id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "source_type" "CaseSourceType" NOT NULL DEFAULT 'OBSERVATION',
    "diagnosis_ref" VARCHAR(128),
    "health_status" "HealthStatus" NOT NULL DEFAULT 'ATTENTION',
    "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
    "follow_up_status" "CaseFollowUpStatus" NOT NULL DEFAULT 'OPEN',
    "opened_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMP(3),
    "close_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agricultural_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recommendations" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "action_text" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "scientific_source" VARCHAR(255) NOT NULL,
    "application_conditions" TEXT,
    "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "field_tasks" (
    "id" UUID NOT NULL,
    "task_code" VARCHAR(32) NOT NULL,
    "farm_id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "assignee_id" UUID NOT NULL,
    "assigned_by_id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "instructions" TEXT,
    "due_date" TIMESTAMP(3) NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'PENDING',
    "completed_at" TIMESTAMP(3),
    "completion_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "field_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "follow_up_reviews" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "reviewer_id" UUID NOT NULL,
    "before_inspection_id" UUID,
    "after_inspection_id" UUID,
    "comparison_notes" TEXT NOT NULL,
    "outcome" "FollowUpOutcome" NOT NULL,
    "reviewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "follow_up_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "farm_operations" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "tree_id" UUID,
    "case_id" UUID,
    "executor_id" UUID NOT NULL,
    "operation_type" "OperationType" NOT NULL,
    "quantity" DECIMAL(10,2),
    "unit" VARCHAR(32),
    "notes" TEXT,
    "executed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "farm_operations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alerts" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "case_id" UUID,
    "title" VARCHAR(200) NOT NULL,
    "reason" TEXT NOT NULL,
    "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
    "status" "AlertStatus" NOT NULL DEFAULT 'UNREAD',
    "acknowledged_by_id" UUID,
    "acknowledged_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" UUID NOT NULL,
    "report_code" VARCHAR(64) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "farm_id" UUID NOT NULL,
    "case_id" UUID,
    "created_by_id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "period_start" TIMESTAMP(3),
    "period_end" TIMESTAMP(3),
    "snapshot_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "farm_id" UUID,
    "actor_id" UUID NOT NULL,
    "action" VARCHAR(64) NOT NULL,
    "resource_type" VARCHAR(64) NOT NULL,
    "resource_id" VARCHAR(64) NOT NULL,
    "details" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "farm_memberships_farm_id_status_idx" ON "farm_memberships"("farm_id", "status");

-- CreateIndex
CREATE INDEX "farm_memberships_user_id_status_idx" ON "farm_memberships"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "farm_memberships_user_id_farm_id_key" ON "farm_memberships"("user_id", "farm_id");

-- CreateIndex
CREATE INDEX "farms_owner_id_idx" ON "farms"("owner_id");

-- CreateIndex
CREATE INDEX "agricultural_zones_farm_id_idx" ON "agricultural_zones"("farm_id");

-- CreateIndex
CREATE UNIQUE INDEX "agricultural_zones_farm_id_code_key" ON "agricultural_zones"("farm_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "trees_qr_code_key" ON "trees"("qr_code");

-- CreateIndex
CREATE INDEX "trees_farm_id_zone_id_idx" ON "trees"("farm_id", "zone_id");

-- CreateIndex
CREATE UNIQUE INDEX "trees_farm_id_tree_code_key" ON "trees"("farm_id", "tree_code");

-- CreateIndex
CREATE INDEX "inspections_farm_id_captured_at_idx" ON "inspections"("farm_id", "captured_at");

-- CreateIndex
CREATE INDEX "inspections_tree_id_idx" ON "inspections"("tree_id");

-- CreateIndex
CREATE UNIQUE INDEX "agricultural_cases_case_code_key" ON "agricultural_cases"("case_code");

-- CreateIndex
CREATE INDEX "agricultural_cases_farm_id_follow_up_status_idx" ON "agricultural_cases"("farm_id", "follow_up_status");

-- CreateIndex
CREATE INDEX "agricultural_cases_tree_id_idx" ON "agricultural_cases"("tree_id");

-- CreateIndex
CREATE INDEX "recommendations_farm_id_case_id_idx" ON "recommendations"("farm_id", "case_id");

-- CreateIndex
CREATE UNIQUE INDEX "field_tasks_task_code_key" ON "field_tasks"("task_code");

-- CreateIndex
CREATE INDEX "field_tasks_farm_id_status_due_date_idx" ON "field_tasks"("farm_id", "status", "due_date");

-- CreateIndex
CREATE INDEX "field_tasks_case_id_idx" ON "field_tasks"("case_id");

-- CreateIndex
CREATE INDEX "follow_up_reviews_farm_id_case_id_idx" ON "follow_up_reviews"("farm_id", "case_id");

-- CreateIndex
CREATE INDEX "farm_operations_farm_id_executed_at_idx" ON "farm_operations"("farm_id", "executed_at");

-- CreateIndex
CREATE INDEX "alerts_farm_id_status_idx" ON "alerts"("farm_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "reports_report_code_key" ON "reports"("report_code");

-- CreateIndex
CREATE INDEX "reports_farm_id_created_at_idx" ON "reports"("farm_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_farm_id_created_at_idx" ON "audit_logs"("farm_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");

-- AddForeignKey
ALTER TABLE "farm_memberships" ADD CONSTRAINT "farm_memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_memberships" ADD CONSTRAINT "farm_memberships_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farms" ADD CONSTRAINT "farms_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agricultural_zones" ADD CONSTRAINT "agricultural_zones_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trees" ADD CONSTRAINT "trees_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trees" ADD CONSTRAINT "trees_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "agricultural_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "agricultural_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_tree_id_fkey" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_inspector_id_fkey" FOREIGN KEY ("inspector_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agricultural_cases" ADD CONSTRAINT "agricultural_cases_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agricultural_cases" ADD CONSTRAINT "agricultural_cases_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "agricultural_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agricultural_cases" ADD CONSTRAINT "agricultural_cases_tree_id_fkey" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agricultural_cases" ADD CONSTRAINT "agricultural_cases_inspection_id_fkey" FOREIGN KEY ("inspection_id") REFERENCES "inspections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agricultural_cases" ADD CONSTRAINT "agricultural_cases_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "agricultural_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_tasks" ADD CONSTRAINT "field_tasks_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_tasks" ADD CONSTRAINT "field_tasks_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "agricultural_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_tasks" ADD CONSTRAINT "field_tasks_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_tasks" ADD CONSTRAINT "field_tasks_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_reviews" ADD CONSTRAINT "follow_up_reviews_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_reviews" ADD CONSTRAINT "follow_up_reviews_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "agricultural_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_reviews" ADD CONSTRAINT "follow_up_reviews_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_reviews" ADD CONSTRAINT "follow_up_reviews_before_inspection_id_fkey" FOREIGN KEY ("before_inspection_id") REFERENCES "inspections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_reviews" ADD CONSTRAINT "follow_up_reviews_after_inspection_id_fkey" FOREIGN KEY ("after_inspection_id") REFERENCES "inspections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_operations" ADD CONSTRAINT "farm_operations_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_operations" ADD CONSTRAINT "farm_operations_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "agricultural_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_operations" ADD CONSTRAINT "farm_operations_tree_id_fkey" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_operations" ADD CONSTRAINT "farm_operations_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "agricultural_cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_operations" ADD CONSTRAINT "farm_operations_executor_id_fkey" FOREIGN KEY ("executor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "agricultural_cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_acknowledged_by_id_fkey" FOREIGN KEY ("acknowledged_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "agricultural_cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
