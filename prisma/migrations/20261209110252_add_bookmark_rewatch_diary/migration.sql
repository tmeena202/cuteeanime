-- AlterTable
ALTER TABLE "Bookmark" ADD COLUMN     "finishedAt" TIMESTAMP(3),
ADD COLUMN     "rewatchCount" INTEGER NOT NULL DEFAULT 0;
