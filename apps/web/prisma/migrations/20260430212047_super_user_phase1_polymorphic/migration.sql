/*
  Warnings:

  - Added the required column `target_id` to the `report` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ReportTargetType" AS ENUM ('USER', 'MEDIA', 'REVIEW', 'EVENT');

-- AlterTable
ALTER TABLE "event" ADD COLUMN     "cancelled_at" TIMESTAMP(3),
ADD COLUMN     "cancelled_by_id" TEXT,
ADD COLUMN     "cancelled_reason" TEXT;

-- AlterTable
ALTER TABLE "media" ADD COLUMN     "hidden_at" TIMESTAMP(3),
ADD COLUMN     "hidden_by_id" TEXT,
ADD COLUMN     "hidden_reason" TEXT;

-- AlterTable
ALTER TABLE "report" ADD COLUMN     "target_id" TEXT NOT NULL,
ADD COLUMN     "target_type" "ReportTargetType" NOT NULL DEFAULT 'USER';

-- AlterTable
ALTER TABLE "review" ADD COLUMN     "hidden_at" TIMESTAMP(3),
ADD COLUMN     "hidden_by_id" TEXT,
ADD COLUMN     "hidden_reason" TEXT;

-- CreateIndex
CREATE INDEX "report_status_created_at_idx" ON "report"("status", "created_at");

-- CreateIndex
CREATE INDEX "report_target_type_target_id_idx" ON "report"("target_type", "target_id");

-- CreateIndex
CREATE INDEX "report_reported_id_idx" ON "report"("reported_id");

-- Backfill: Set target_id to reported_id for existing reports (polymorphic USER target)
UPDATE "report" SET "target_id" = "reported_id" WHERE "target_id" = '' OR "target_id" IS NULL;
