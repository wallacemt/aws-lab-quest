/**
 * F5.3 — buildFlashcardFront / buildFlashcardDraft (pure).
 * Covers AC-36 (truncation, blob placeholder, multi-correct back) and
 * AC-F53-01 (determinism: same statement -> byte-identical front).
 */
import { describe, expect, it } from "vitest";
import { buildFlashcardDraft, buildFlashcardFront, FlashcardSeed } from "@/features/retention/lib/flashcard-seed";

// A realistic long enunciado: short words separated by spaces, so no run of
// 64+ characters looks like a blob token. Repeated to clear 300 chars.
const SENTENCE = "Uma empresa precisa migrar sua carga de trabalho critica para a nuvem AWS com alta disponibilidade. ";
const longStatement = SENTENCE.repeat(5);

describe("buildFlashcardFront", () => {
  it("leaves a short statement untouched and reports no truncation", () => {
    const result = buildFlashcardFront("O que e uma VPC?");
    expect(result).toEqual({ front: "O que e uma VPC?", truncated: false });
  });

  it("truncates a statement over 300 chars with an ellipsis and flags truncated", () => {
    const result = buildFlashcardFront(longStatement);

    expect(result.truncated).toBe(true);
    expect(result.front.length).toBe(300);
    expect(result.front.endsWith("…")).toBe(true);
    expect(result.front.startsWith(longStatement.slice(0, 50))).toBe(true);
  });

  it("replaces a blob-like token with the placeholder instead of copying it literally", () => {
    const blob = "QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVphYmNkZWZnaGlqa2xtbm9wcXJzdHV2d3h5ejAxMjM0NTY3ODk=";
    const statement = `Mensagem de falha de autorizacao codificada: ${blob} Como proceder?`;

    const result = buildFlashcardFront(statement);

    expect(result.front).not.toContain(blob);
    expect(result.front).toContain("[valor codificado]");
    expect(result.front).toContain("Como proceder?");
  });

  it("does not touch a URL even if it is long enough to look like a blob", () => {
    const url = `https://docs.aws.amazon.com/${"a".repeat(80)}`;
    const result = buildFlashcardFront(`Veja ${url} para mais detalhes.`);
    expect(result.front).toContain(url);
  });

  it("is deterministic: the same statement always produces the same front (AC-F53-01)", () => {
    expect(buildFlashcardFront(longStatement)).toEqual(buildFlashcardFront(longStatement));
  });
});

describe("buildFlashcardDraft", () => {
  const baseSeed: FlashcardSeed = {
    questionId: "q-1",
    statement: "Qual servico AWS e usado para armazenamento de objetos?",
    correctOptionsText: ["Amazon S3"],
    correctExplanation: "S3 e um servico de armazenamento de objetos altamente durável.",
    topic: "Storage",
  };

  it("builds front/back/topic from the seed, propagating the truncation flag", () => {
    const draft = buildFlashcardDraft(baseSeed);

    expect(draft.front).toBe(baseSeed.statement);
    expect(draft.truncatedFront).toBe(false);
    expect(draft.back).toBe("Resposta: Amazon S3\n\nS3 e um servico de armazenamento de objetos altamente durável.");
    expect(draft.topic).toBe("Storage");
  });

  it("concatenates every correct option's text in the back for a multi-select question", () => {
    const draft = buildFlashcardDraft({
      ...baseSeed,
      correctOptionsText: ["Amazon S3", "Amazon EBS"],
      correctExplanation: undefined,
    });

    expect(draft.back).toBe("Resposta: Amazon S3; Amazon EBS");
  });

  it("truncates the statement for a long enunciado and substitutes the blob placeholder (AC-36)", () => {
    const blob = "QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVphYmNkZWZnaGlqa2xtbm9wcXJzdHV2d3h5ejAxMjM0NTY3ODk=";
    const draft = buildFlashcardDraft({
      ...baseSeed,
      statement: `Enunciado longo com token codificado: ${blob} seguido de ${longStatement}`,
    });

    expect(draft.truncatedFront).toBe(true);
    expect(draft.front.length).toBeLessThanOrEqual(300);
    expect(draft.front).not.toContain(blob);
    expect(draft.front).toContain("[valor codificado]");
  });
});
