-- CreateEnum
CREATE TYPE "AdminActionType" AS ENUM ('WARN', 'BAN', 'UNBAN', 'HIDE_MEDIA', 'UNHIDE_MEDIA', 'HIDE_REVIEW', 'UNHIDE_REVIEW', 'CANCEL_EVENT', 'RESTORE_EVENT', 'RESOLVE_REPORT', 'DISMISS_REPORT', 'MARK_REVIEWED');

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "banned_at" TIMESTAMP(3),
ADD COLUMN     "banned_by_id" TEXT,
ADD COLUMN     "banned_reason" TEXT,
ADD COLUMN     "is_admin" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "warning_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "warning" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "issued_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warning_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_action" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "action" "AdminActionType" NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "reason" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_action_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "warning_user_id_created_at_idx" ON "warning"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "admin_action_actor_id_created_at_idx" ON "admin_action"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "admin_action_target_type_target_id_idx" ON "admin_action"("target_type", "target_id");

-- CreateIndex
CREATE INDEX "admin_action_created_at_idx" ON "admin_action"("created_at");

-- CreateIndex
CREATE INDEX "user_banned_at_idx" ON "user"("banned_at");

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_banned_by_id_fkey" FOREIGN KEY ("banned_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warning" ADD CONSTRAINT "warning_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warning" ADD CONSTRAINT "warning_issued_by_id_fkey" FOREIGN KEY ("issued_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_action" ADD CONSTRAINT "admin_action_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
