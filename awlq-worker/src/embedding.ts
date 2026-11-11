import type { FeatureExtractionPipeline } from "@xenova/transformers";

// Runs locally (ONNX runtime, CPU) via transformers.js — no API key, no rate
// limit, no cost. Same model/dims as autosci's self-hosted embedding service
// (eng2tech-vps), reused here instead of depending on that client VPS.
const MODEL_NAME = "Xenova/all-MiniLM-L6-v2";

let pipelinePromise: Promise<FeatureExtractionPipeline> | null = null;

function getPipeline(): Promise<FeatureExtractionPipeline> {
  if (!pipelinePromise) {
    pipelinePromise = import("@xenova/transformers").then(({ pipeline }) =>
      pipeline("feature-extraction", MODEL_NAME),
    );
  }
  return pipelinePromise;
}

/** Returns a 384-dim embedding for the given text, computed locally, or null on failure. */
export async function getEmbedding(text: string): Promise<number[] | null> {
  try {
    const extractor = await getPipeline();
    const output = await extractor(text, { pooling: "mean", normalize: true });
    return Array.from(output.data as Float32Array);
  } catch (err) {
    console.warn("[embedding] local inference failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

/** Formats a vector for a raw SQL `::vector` cast. */
export function toVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}
