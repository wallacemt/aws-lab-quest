import { loadOpenRouterKey } from "./ai-config.js";

const EMBEDDING_URL = "https://openrouter.ai/api/v1/embeddings";
const EMBEDDING_MODEL = "openai/text-embedding-3-small";

/** Returns a 1536-dim embedding for the given text via OpenRouter, or null if embeddings aren't available. */
export async function getEmbedding(text: string): Promise<number[] | null> {
  const apiKey = await loadOpenRouterKey();
  if (!apiKey) return null;

  const res = await fetch(EMBEDDING_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: EMBEDDING_MODEL, input: text }),
  });
  if (!res.ok) {
    console.warn(`[embedding] OpenRouter error ${res.status}: ${await res.text().catch(() => res.statusText)}`);
    return null;
  }

  const data = (await res.json()) as { data?: Array<{ embedding: number[] }> };
  return data.data?.[0]?.embedding ?? null;
}

/** Formats a vector for a raw SQL `::vector` cast. */
export function toVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}
