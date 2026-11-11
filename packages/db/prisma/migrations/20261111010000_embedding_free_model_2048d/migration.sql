-- The account's OpenRouter key has a $0 usage limit, so any paid embedding
-- model (e.g. text-embedding-3-small) 403s. Switched to the free
-- nvidia/nemotron-3-embed-1b:free model, which returns 2048-dim vectors
-- instead of 1536. No data was ever written to the 1536-dim column (the
-- earlier backfill attempt failed entirely on the key limit), so this is
-- a clean type change, not a destructive migration of real vectors.
--
-- pgvector's HNSW/ivfflat indexes cap out at 2000 dimensions, so 2048 can't
-- be indexed with the built-in vector ops — dropped the index. Fine at the
-- current ~7K rows: duplicate-detection already does a full self-join
-- without an index (see the trigram query it runs alongside), so this adds
-- no new bottleneck. Revisit (truncate to <=2000 dims, or switch to
-- halfvec) if the question pool grows enough for this scan to matter.
DROP INDEX IF EXISTS "StudyQuestion_embedding_idx";

ALTER TABLE "StudyQuestion" ALTER COLUMN embedding TYPE vector(2048);
