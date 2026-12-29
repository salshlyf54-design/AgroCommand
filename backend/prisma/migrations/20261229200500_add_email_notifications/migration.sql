-- CreateEnum
CREATE TYPE "EmailDeliveryStatus" AS ENUM ('QUEUED', 'SENT_SMTP', 'SIMULATED_OUTBOX', 'FAILED');

-- CreateTable
CREATE TABLE "email_notifications" (
    "id" UUID NOT NULL,
    "farm_id" UUID,
    "triggered_by_id" UUID,
    "recipient_email" VARCHAR(150) NOT NULL,
    "recipient_name" VARCHAR(150),
    "subject" VARCHAR(255) NOT NULL,
    "body_text" TEXT NOT NULL,
    "body_html" TEXT,
    "event_type" VARCHAR(64) NOT NULL,
    "resource_type" VARCHAR(64),
    "resource_id" VARCHAR(64),
    "status" "EmailDeliveryStatus" NOT NULL DEFAULT 'SIMULATED_OUTBOX',
    "provider_message_id" VARCHAR(255),
    "error_message" TEXT,
    "sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "email_notifications_farm_id_created_at_idx" ON "email_notifications"("farm_id", "created_at");

-- CreateIndex
CREATE INDEX "email_notifications_recipient_email_created_at_idx" ON "email_notifications"("recipient_email", "created_at");

-- AddForeignKey
ALTER TABLE "email_notifications" ADD CONSTRAINT "email_notifications_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_notifications" ADD CONSTRAINT "email_notifications_triggered_by_id_fkey" FOREIGN KEY ("triggered_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
