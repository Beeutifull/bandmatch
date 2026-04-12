/*
  Warnings:

  - A unique constraint covering the columns `[pending_email_token]` on the table `user` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "user" ADD COLUMN     "email_notifications" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "pending_email" TEXT,
ADD COLUMN     "pending_email_expiry" TIMESTAMP(3),
ADD COLUMN     "pending_email_token" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "user_pending_email_token_key" ON "user"("pending_email_token");
