/*
  Warnings:

  - You are about to drop the column `type` on the `user` table. All the data in the column will be lost.
  - You are about to drop the `band_profile` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum (idempotent)
DO $$ BEGIN
  CREATE TYPE "BandRole" AS ENUM ('ADMIN', 'MEMBER');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "InviteStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AlterEnum (idempotent)
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'BAND_INVITE';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'BAND_ACCEPTED';

-- DropForeignKey (idempotent)
ALTER TABLE "band_genre" DROP CONSTRAINT IF EXISTS "band_genre_band_id_fkey";
ALTER TABLE "band_instrument_need" DROP CONSTRAINT IF EXISTS "band_instrument_need_band_id_fkey";

-- Clear old data that referenced band_profile
DELETE FROM "band_genre";
DELETE FROM "band_instrument_need";

-- DropForeignKey (band_profile may already be dropped)
DO $$ BEGIN
  ALTER TABLE "band_profile" DROP CONSTRAINT IF EXISTS "band_profile_user_id_fkey";
EXCEPTION WHEN undefined_table THEN NULL;
END $$;

-- AlterTable
ALTER TABLE "user" DROP COLUMN IF EXISTS "type";

-- DropTable
DROP TABLE IF EXISTS "band_profile";

-- DropEnum
DROP TYPE IF EXISTS "UserType";

-- CreateTable
CREATE TABLE IF NOT EXISTS "band" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "bio" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "founded_year" INTEGER,
    "rehearsal_freq" TEXT,
    "has_gigs" BOOLEAN NOT NULL DEFAULT false,
    "repertoire_desc" TEXT,
    "phone" TEXT,
    "website_url" TEXT,
    "instagram_handle" TEXT,
    "youtube_url" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "band_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "band_member" (
    "band_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" "BandRole" NOT NULL DEFAULT 'MEMBER',
    "instrument_id" TEXT,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "band_member_pkey" PRIMARY KEY ("band_id","user_id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "band_invite" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "invited_user_id" TEXT NOT NULL,
    "invited_by_id" TEXT NOT NULL,
    "status" "InviteStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responded_at" TIMESTAMP(3),

    CONSTRAINT "band_invite_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey (idempotent via DO blocks)
DO $$ BEGIN
  ALTER TABLE "band_genre" ADD CONSTRAINT "band_genre_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "band"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "band_instrument_need" ADD CONSTRAINT "band_instrument_need_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "band"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "band" ADD CONSTRAINT "band_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "band_member" ADD CONSTRAINT "band_member_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "band"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "band_member" ADD CONSTRAINT "band_member_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "band_member" ADD CONSTRAINT "band_member_instrument_id_fkey" FOREIGN KEY ("instrument_id") REFERENCES "instrument"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "band_invite" ADD CONSTRAINT "band_invite_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "band"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "band_invite" ADD CONSTRAINT "band_invite_invited_user_id_fkey" FOREIGN KEY ("invited_user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "band_invite" ADD CONSTRAINT "band_invite_invited_by_id_fkey" FOREIGN KEY ("invited_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
