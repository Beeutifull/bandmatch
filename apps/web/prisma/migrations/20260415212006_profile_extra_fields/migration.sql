-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY');

-- CreateEnum
CREATE TYPE "MusicEducation" AS ENUM ('SELF_TAUGHT', 'MUSIC_SCHOOL', 'UNIVERSITY', 'CONSERVATORY', 'PRIVATE_LESSONS');

-- CreateEnum
CREATE TYPE "Commitment" AS ENUM ('HOBBY', 'PART_TIME', 'PROFESSIONAL');

-- CreateEnum
CREATE TYPE "TravelRadius" AS ENUM ('CITY_ONLY', 'REGIONAL', 'COUNTRY', 'INTERNATIONAL');

-- AlterTable
ALTER TABLE "musician_profile" ADD COLUMN     "commitment" "Commitment",
ADD COLUMN     "music_education" "MusicEducation",
ADD COLUMN     "travel_radius" "TravelRadius";

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "gender" "Gender";
