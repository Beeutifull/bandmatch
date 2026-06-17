-- AlterTable
ALTER TABLE "musician_profile" ADD COLUMN     "instagram_public" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "phone_public" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "tiktok_handle" TEXT,
ADD COLUMN     "tiktok_public" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "website_public" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "youtube_public" BOOLEAN NOT NULL DEFAULT true;
