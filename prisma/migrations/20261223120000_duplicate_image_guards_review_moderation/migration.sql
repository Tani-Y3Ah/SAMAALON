-- AlterTable
ALTER TABLE "AccommodationImage" ADD COLUMN     "contentHash" TEXT;

-- AlterTable
ALTER TABLE "BeachImage" ADD COLUMN     "contentHash" TEXT;

-- AlterTable
ALTER TABLE "BlogImage" ADD COLUMN     "contentHash" TEXT;

-- AlterTable
ALTER TABLE "Review" ADD COLUMN     "flagged" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "flaggedWords" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "moderatedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "RoomTypeImage" ADD COLUMN     "contentHash" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "reviewBlockedAt" TIMESTAMP(3),
ADD COLUMN     "reviewBlockedBy" TEXT,
ADD COLUMN     "reviewBlockedReason" TEXT;

-- Deduplicate existing gallery rows before enforcing per-gallery URL uniqueness.
-- Keep the lowest sortOrder row (oldest id on ties); the rest are duplicate records.
DELETE FROM "BeachImage" WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY "beachId", url ORDER BY "sortOrder" ASC, id ASC) AS rn
    FROM "BeachImage"
  ) ranked WHERE rn > 1
);

DELETE FROM "AccommodationImage" WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY "accommodationId", url ORDER BY "sortOrder" ASC, id ASC) AS rn
    FROM "AccommodationImage"
  ) ranked WHERE rn > 1
);

DELETE FROM "RoomTypeImage" WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY "roomTypeId", url ORDER BY "sortOrder" ASC, id ASC) AS rn
    FROM "RoomTypeImage"
  ) ranked WHERE rn > 1
);

DELETE FROM "BlogImage" WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY "blogPostId", url ORDER BY "sortOrder" ASC, id ASC) AS rn
    FROM "BlogImage"
  ) ranked WHERE rn > 1
);

-- CreateIndex
CREATE UNIQUE INDEX "AccommodationImage_accommodationId_url_key" ON "AccommodationImage"("accommodationId", "url");

-- CreateIndex
CREATE UNIQUE INDEX "AccommodationImage_accommodationId_contentHash_key" ON "AccommodationImage"("accommodationId", "contentHash");

-- CreateIndex
CREATE UNIQUE INDEX "BeachImage_beachId_url_key" ON "BeachImage"("beachId", "url");

-- CreateIndex
CREATE UNIQUE INDEX "BeachImage_beachId_contentHash_key" ON "BeachImage"("beachId", "contentHash");

-- CreateIndex
CREATE UNIQUE INDEX "BlogImage_blogPostId_url_key" ON "BlogImage"("blogPostId", "url");

-- CreateIndex
CREATE UNIQUE INDEX "BlogImage_blogPostId_contentHash_key" ON "BlogImage"("blogPostId", "contentHash");

-- CreateIndex
CREATE UNIQUE INDEX "RoomTypeImage_roomTypeId_url_key" ON "RoomTypeImage"("roomTypeId", "url");

-- CreateIndex
CREATE UNIQUE INDEX "RoomTypeImage_roomTypeId_contentHash_key" ON "RoomTypeImage"("roomTypeId", "contentHash");
