-- Enables trigram similarity search, used to detect near-duplicate StudyQuestion
-- statements (reworded but semantically identical questions). Already created
-- manually on the production database; this migration keeps dev/CI/future
-- environments in sync.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Speeds up the similarity() scans in /api/admin/questions/duplicates and the
-- resolution flow from a full table scan to an index-backed lookup.
CREATE INDEX IF NOT EXISTS "StudyQuestion_statement_trgm_idx"
  ON "StudyQuestion" USING gin (statement gin_trgm_ops);
