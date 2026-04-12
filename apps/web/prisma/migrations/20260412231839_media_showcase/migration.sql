/*
  Warnings:

  - You are about to drop the column `size` on the `media` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "MediaStatus" AS ENUM ('UPLOADING', 'PROCESSING', 'READY', 'FAILED');

-- AlterTable
ALTER TABLE "media" DROP COLUMN "size",
ADD COLUMN     "error_message" TEXT,
ADD COLUMN     "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "final_size" INTEGER,
ADD COLUMN     "height" INTEGER,
ADD COLUMN     "original_size" INTEGER,
ADD COLUMN     "processing_started_at" TIMESTAMP(3),
ADD COLUMN     "status" "MediaStatus" NOT NULL DEFAULT 'READY',
ADD COLUMN     "thumbnail_url" TEXT,
ADD COLUMN     "width" INTEGER;

-- CreateIndex
CREATE INDEX "media_user_id_type_idx" ON "media"("user_id", "type");
