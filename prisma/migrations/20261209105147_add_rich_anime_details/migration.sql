-- AlterTable
ALTER TABLE "Anime" ADD COLUMN     "characters" JSONB,
ADD COLUMN     "relations" JSONB,
ADD COLUMN     "staff" JSONB,
ADD COLUMN     "tags" JSONB;
