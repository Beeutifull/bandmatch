-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AdminActionType" ADD VALUE 'SCHOOL_CREATE';
ALTER TYPE "AdminActionType" ADD VALUE 'SCHOOL_UPDATE';
ALTER TYPE "AdminActionType" ADD VALUE 'SCHOOL_STAFF_ADD';
ALTER TYPE "AdminActionType" ADD VALUE 'SCHOOL_STAFF_REMOVE';
ALTER TYPE "AdminActionType" ADD VALUE 'SCHOOL_CODES_CREATE';
ALTER TYPE "AdminActionType" ADD VALUE 'SCHOOL_CODE_REVOKE';
ALTER TYPE "AdminActionType" ADD VALUE 'SCHOOL_VERIFICATION_REVOKE';

-- AlterTable
ALTER TABLE "school_partner" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "staff_school_id" TEXT;

-- CreateTable
CREATE TABLE "school_code" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "program" TEXT,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3),
    "used_at" TIMESTAMP(3),
    "used_by_id" TEXT,
    "revoked_at" TIMESTAMP(3),

    CONSTRAINT "school_code_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "school_code_code_key" ON "school_code"("code");

-- CreateIndex
CREATE INDEX "school_code_school_id_created_at_idx" ON "school_code"("school_id", "created_at");

-- CreateIndex
CREATE INDEX "school_code_used_by_id_idx" ON "school_code"("used_by_id");

-- CreateIndex
CREATE INDEX "user_staff_school_id_idx" ON "user"("staff_school_id");

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_staff_school_id_fkey" FOREIGN KEY ("staff_school_id") REFERENCES "school_partner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_code" ADD CONSTRAINT "school_code_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "school_partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_code" ADD CONSTRAINT "school_code_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_code" ADD CONSTRAINT "school_code_used_by_id_fkey" FOREIGN KEY ("used_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
