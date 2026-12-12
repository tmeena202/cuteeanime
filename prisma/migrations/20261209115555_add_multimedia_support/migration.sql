-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('ANIME', 'MANGA', 'MANHWA', 'MANHUA', 'DONGHUA', 'MOVIE');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AnimeType" ADD VALUE 'MANGA';
ALTER TYPE "AnimeType" ADD VALUE 'ONE_SHOT';
ALTER TYPE "AnimeType" ADD VALUE 'NOVEL';

-- AlterTable
ALTER TABLE "Anime" ADD COLUMN     "chapters" INTEGER,
ADD COLUMN     "countryOfOrigin" TEXT NOT NULL DEFAULT 'JP',
ADD COLUMN     "mediaKind" "MediaKind" NOT NULL DEFAULT 'ANIME',
ADD COLUMN     "volumes" INTEGER;

-- AlterTable
ALTER TABLE "Bookmark" ADD COLUMN     "chaptersRead" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "volumesRead" INTEGER NOT NULL DEFAULT 0;
