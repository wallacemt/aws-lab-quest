-- Semantic near-duplicate detection: pg_trgm (character-level) misses AI-paraphrased
-- questions that reuse the same scenario with different nouns (e.g. swapping
-- "e-commerce startup" for "streaming company"). Embeddings catch that.
-- Already enabled manually on production; this migration keeps dev/CI in sync.
CREATE EXTENSION IF NOT EXISTS vector;

-- Nullable: only populated going forward (new ingestion) and via the
-- backfill-embeddings WorkerTrigger for pre-existing rows. Dimension is
-- corrected to 2048 by the next migration (nvidia/nemotron-3-embed-1b:free).
ALTER TABLE "StudyQuestion" ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- HNSW over cosine distance — fine at 7K rows today, keeps duplicate-detection
-- queries index-backed as the question pool grows.
CREATE INDEX IF NOT EXISTS "StudyQuestion_embedding_idx"
  ON "StudyQuestion" USING hnsw (embedding vector_cosine_ops);
