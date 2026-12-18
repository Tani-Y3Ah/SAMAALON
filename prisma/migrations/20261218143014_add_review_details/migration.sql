-- CreateEnum
CREATE TYPE "TravelType" AS ENUM ('BUSINESS', 'COUPLES', 'FAMILY', 'FRIENDS', 'SOLO');

-- AlterTable
ALTER TABLE "Review" ADD COLUMN     "photos" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "title" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "travelType" "TravelType",
ADD COLUMN     "visitedAt" TIMESTAMP(3);
