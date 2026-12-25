import type { QuestionOption } from "@/lib/types";

/** Trecho da questão destacado durante o estudo. Posições contadas no texto já formatado. */
export type QuestionHighlight = {
  id: string;
  field: HighlightField;
  start: number;
  end: number;
  quote: string;
  note?: string;
};

export type HighlightField = "statement" | QuestionOption;
export type HighlightRange = Pick<QuestionHighlight, "field" | "start" | "end">;

export const HIGHLIGHT_LIMITS = { perQuestion: 10, quote: 400, note: 160 } as const;

const FIELDS: HighlightField[] = ["statement", "A", "B", "C", "D", "E"];

export function highlightFieldLabel(field: HighlightField) {
  return field === "statement" ? "Enunciado" : `Alternativa ${field}`;
}

/** Tira os espaços das pontas. `null` quando não sobra texto. */
export function trimRange(text: string, start: number, end: number) {
  const slice = text.slice(start, end);
  if (!slice.trim()) return null;
  return {
    start: start + slice.length - slice.trimStart().length,
    end: end - (slice.length - slice.trimEnd().length),
  };
}

/**
 * Inclui um trecho, unindo os que se sobrepõem a ele. Devolve a lista original
 * quando o trecho não cabe nos limites.
 */
export function addHighlight(
  list: QuestionHighlight[],
  { field, start, end }: HighlightRange,
  text: string,
): QuestionHighlight[] {
  const touching = list.filter((h) => h.field === field && h.start < end && h.end > start);
  const from = Math.min(start, ...touching.map((h) => h.start));
  const to = Math.max(end, ...touching.map((h) => h.end));
  const rest = list.filter((h) => !touching.includes(h));
  if (to - from > HIGHLIGHT_LIMITS.quote || rest.length >= HIGHLIGHT_LIMITS.perQuestion) {
    return list;
  }
  const note = touching
    .map((h) => h.note)
    .filter(Boolean)
    .join(" · ")
    .slice(0, HIGHLIGHT_LIMITS.note);
  return [
    ...rest,
    {
      id: `${field}-${from}-${to}`,
      field,
      start: from,
      end: to,
      quote: text.slice(from, to),
      ...(note && { note }),
    },
  ].sort((a, b) => FIELDS.indexOf(a.field) - FIELDS.indexOf(b.field) || a.start - b.start);
}

/** Posição do destaque no texto atual. O texto pode ter mudado desde que o histórico foi salvo. */
export function locateHighlight(text: string, { start, end, quote }: QuestionHighlight) {
  if (text.slice(start, end) === quote) return { start, end };
  const found = text.indexOf(quote);
  return found < 0 ? null : { start: found, end: found + quote.length };
}

/** Divide o texto em frases, para destacar sem precisar selecionar com o ponteiro. */
export function splitSentences(text: string) {
  const parts: { start: number; end: number }[] = [];
  for (const match of text.matchAll(/[^\n.!?]*(?:[.!?](?!\s|$)[^\n.!?]*)*[.!?]*/g)) {
    const range = trimRange(text, match.index, match.index + match[0].length);
    if (range && range.end - range.start <= HIGHLIGHT_LIMITS.quote) parts.push(range);
  }
  return parts;
}

/** Aceita só destaques bem formados. Dados vindos do navegador ou de históricos antigos. */
export function sanitizeHighlights(input: unknown): QuestionHighlight[] {
  if (!Array.isArray(input)) return [];
  return input
    .flatMap((raw): QuestionHighlight[] => {
      if (!raw || typeof raw !== "object") return [];
      const { field, start, end, quote, note } = raw as Record<string, unknown>;
      if (!FIELDS.includes(field as HighlightField)) return [];
      if (!Number.isInteger(start) || !Number.isInteger(end)) return [];
      if (typeof quote !== "string" || !quote.trim() || quote.length > HIGHLIGHT_LIMITS.quote) {
        return [];
      }
      const [from, to] = [start as number, end as number];
      if (from < 0 || to - from !== quote.length) return [];
      const text = typeof note === "string" ? note.trim().slice(0, HIGHLIGHT_LIMITS.note) : "";
      return [
        {
          id: `${field}-${from}-${to}`,
          field: field as HighlightField,
          start: from,
          end: to,
          quote,
          ...(text && { note: text }),
        },
      ];
    })
    .slice(0, HIGHLIGHT_LIMITS.perQuestion);
}
