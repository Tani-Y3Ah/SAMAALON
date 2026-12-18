-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable: Review.status was declared in schema.prisma but missing from
-- the baseline migration (drift). Existing rows default to PENDING.
ALTER TABLE "Review" ADD COLUMN "status" "ModerationStatus" NOT NULL DEFAULT 'PENDING';

-- AlterTable: RoomType.imageUrl was declared in schema.prisma but missing
-- from the baseline migration (drift).
ALTER TABLE "RoomType" ADD COLUMN "imageUrl" TEXT;
