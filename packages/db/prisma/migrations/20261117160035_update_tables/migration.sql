/*
  Warnings:

  - You are about to drop the column `embedding` on the `StudyQuestion` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "StudyQuestion_embedding_idx";

-- DropIndex
DROP INDEX "StudyQuestion_statement_trgm_idx";

-- AlterTable
ALTER TABLE "StudyQuestion" DROP COLUMN "embedding";
