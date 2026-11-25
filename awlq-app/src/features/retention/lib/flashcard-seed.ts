import { BLOB_MIN_LENGTH } from "@/lib/rich-text-constants";

/**
 * Minimal question data needed to pre-fill a flashcard form. Mirrors the
 * `flashcardSeed` shape already used by `ReviewItem`
 * (`features/study/review/types.ts`) — kept as its own named type here so
 * the manage route (server) and the F6 form (client) share one contract
 * without the retention feature depending on the study/review module.
 */
export type FlashcardSeed = {
  questionId: string;
  statement: string;
  correctOptionsText: string[];
  correctExplanation?: string;
  topic?: string;
};

export type FlashcardDraft = {
  front: string;
  back: string;
  topic?: string;
  truncatedFront: boolean;
};

const FRONT_MAX_LENGTH = 300;
const BACK_MAX_LENGTH = 2000;
const TOPIC_MAX_LENGTH = 100;
const BLOB_PLACEHOLDER = "[valor codificado]";

// Same shape as the blob token used by segmentRichText (lib/statement-formatting.ts):
// a long run of base64/hex-ish characters that isn't part of a URL. The ":"
// scheme separator isn't in the character class, so a match can start right
// after "https:" — that's why a URL also needs the preceding-context check
// below (same two-part guard as splitBlobs in statement-formatting.ts).
const blobToken = new RegExp(`[A-Za-z0-9+/=_\\-.]{${BLOB_MIN_LENGTH},}`, "g");

function truncateWithEllipsis(text: string, maxLength: number): { text: string; truncated: boolean } {
  if (text.length <= maxLength) return { text, truncated: false };
  return { text: `${text.slice(0, maxLength - 1).trimEnd()}…`, truncated: true };
}

/**
 * Derives a flashcard `front` from a question statement. Blob-like tokens
 * (encoded error payloads, tokens, long ARNs without a scheme) are replaced
 * with a placeholder before measuring length, so truncation never cuts a
 * value in half — and the server-side F5.3 summary queue (see the F5.3
 * addendum) recomputes this exact function to decide whether the client
 * accepted the truncated front unedited.
 */
export function buildFlashcardFront(statement: string): { front: string; truncated: boolean } {
  const withoutBlobs = statement.replace(blobToken, (token, offset: number) => {
    const precedingContext = statement.slice(Math.max(0, offset - 8), offset);
    const isUrl = token.includes("://") || /https?:$/i.test(precedingContext);
    return isUrl ? token : BLOB_PLACEHOLDER;
  });
  const { text, truncated } = truncateWithEllipsis(withoutBlobs.trim(), FRONT_MAX_LENGTH);
  return { front: text, truncated };
}

/** Pure builder for the "Transformar em flashcard" pre-fill (front/back/topic). */
export function buildFlashcardDraft(seed: FlashcardSeed): FlashcardDraft {
  const { front, truncated } = buildFlashcardFront(seed.statement);

  const answer = `Resposta: ${seed.correctOptionsText.join("; ")}`;
  const backRaw = seed.correctExplanation ? `${answer}\n\n${seed.correctExplanation}` : answer;
  const { text: back } = truncateWithEllipsis(backRaw, BACK_MAX_LENGTH);

  return {
    front,
    back,
    topic: seed.topic?.slice(0, TOPIC_MAX_LENGTH),
    truncatedFront: truncated,
  };
}
