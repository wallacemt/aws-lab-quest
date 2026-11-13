CREATE TYPE "ExamLevel" AS ENUM ('FOUNDATIONAL', 'ASSOCIATE', 'PROFESSIONAL', 'SPECIALTY');

ALTER TABLE "CertificationPreset" ADD COLUMN "examLevel" "ExamLevel";
ALTER TABLE "StudyQuestion" ADD COLUMN "domainId" TEXT;

CREATE INDEX "StudyQuestion_domainId_idx" ON "StudyQuestion"("domainId");
ALTER TABLE "StudyQuestion" ADD CONSTRAINT "StudyQuestion_domainId_fkey"
  FOREIGN KEY ("domainId") REFERENCES "ExamBlueprintDomain"("id") ON DELETE SET NULL ON UPDATE CASCADE;
