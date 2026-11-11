-- OpenRouter's free embedding tier caps out at 50 requests/day, far too slow
-- for a ~7K-row backfill. Switched to a locally-run model
-- (Xenova/all-MiniLM-L6-v2 via @xenova/transformers, same model the
-- autosci/eng2tech-vps embedding service uses) — no API, no rate limit,
-- no cost, 384 dims. A partial backfill (108 rows) had already written
-- real 2048-dim vectors before hitting the daily rate limit; those are
-- stale under the new model, not reusable, so they're nulled out first
-- (recomputed by the next backfill run, same as any other NULL row).
--
-- 384 dims fits comfortably under pgvector's 2000-dim HNSW cap, so the
-- index comes back.
UPDATE "StudyQuestion" SET embedding = NULL WHERE embedding IS NOT NULL;

ALTER TABLE "StudyQuestion" ALTER COLUMN embedding TYPE vector(384);

CREATE INDEX IF NOT EXISTS "StudyQuestion_embedding_idx"
  ON "StudyQuestion" USING hnsw (embedding vector_cosine_ops);
