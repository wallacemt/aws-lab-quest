/**
 * F5.3b/d — flashcard-summary.worker (issue #77 / F5.3 addendum §5.5, §10).
 *
 * AC-F53-03: valid AI result updates front+hint, back untouched.
 * AC-F53-04: front already edited by the user -> no AI call, no update.
 * AC-F53-05: card already has a hint -> only front is updated.
 * AC-F53-06: invalid front (too long/empty/invalid JSON) -> interim front kept; network error -> throws (retry).
 * AC-F53-07: running the same job twice is a no-op the second time.
 * AC-F53-08: updateMany always filters by userId too (cross-user isolation).
 * AC-F53-09: no schema change — nothing to assert here beyond "this file touches no Prisma schema".
 */
import { describe, expect, it, vi, beforeEach } from "vitest";

const { mockPrisma, mockCallAI } = vi.hoisted(() => {
  const mockPrisma = {
    flashcard: { findFirst: vi.fn(), updateMany: vi.fn() },
    studyQuestion: { findUnique: vi.fn() },
  };
  const mockCallAI = vi.fn();
  return { mockPrisma, mockCallAI };
});

vi.mock("../prisma.js", () => ({ prisma: mockPrisma }));
vi.mock("../ai.js", () => ({ callAI: mockCallAI }));
vi.mock("../shared/logger.js", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
// createFlashcardSummaryWorker (untested here) pulls in BullMQ's connection at
// module load time; processFlashcardSummaryJob itself never touches it.
vi.mock("../queues/index.js", () => ({ connection: {} }));

import { processFlashcardSummaryJob } from "../workers/flashcard-summary.worker.js";

const FLASHCARD_ID = "card-1";
const USER_ID = "user-1";
const QUESTION_ID = "question-1";
const INTERIM_FRONT = "Enunciado truncado…";

const JOB_DATA = { flashcardId: FLASHCARD_ID, userId: USER_ID, questionId: QUESTION_ID, interimFront: INTERIM_FRONT };

const QUESTION_ROW = {
  statement: "Enunciado completo e bem mais longo do que cabe no front de 300 caracteres.",
  correctOption: "A",
  correctOptions: null,
  cachedExplainSummary: "Resumo pronto da explicacao.",
  explanationA: null,
  explanationB: null,
  explanationC: null,
  explanationD: null,
  explanationE: null,
  cachedExplainA: null,
  cachedExplainB: null,
  cachedExplainC: null,
  cachedExplainD: null,
  cachedExplainE: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AC-F53-04: card already edited before the job ran", () => {
  it("skips without calling the AI when front no longer matches interimFront", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue({ front: "O usuario editou isso", hint: null });

    await processFlashcardSummaryJob(JOB_DATA);

    expect(mockCallAI).not.toHaveBeenCalled();
    expect(mockPrisma.flashcard.updateMany).not.toHaveBeenCalled();
  });

  it("skips without calling the AI when the card no longer exists", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue(null);

    await processFlashcardSummaryJob(JOB_DATA);

    expect(mockCallAI).not.toHaveBeenCalled();
    expect(mockPrisma.flashcard.updateMany).not.toHaveBeenCalled();
  });
});

describe("AC-F53-03: valid AI result updates front and hint, never back", () => {
  it("applies front and hint via a compare-and-set update", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue({ front: INTERIM_FRONT, hint: null });
    mockPrisma.studyQuestion.findUnique.mockResolvedValue(QUESTION_ROW);
    mockCallAI.mockResolvedValue('{"front": "Conceito central resumido", "hint": "Dica resumida"}');
    mockPrisma.flashcard.updateMany.mockResolvedValue({ count: 1 });

    await processFlashcardSummaryJob(JOB_DATA);

    expect(mockPrisma.flashcard.updateMany).toHaveBeenCalledWith({
      where: { id: FLASHCARD_ID, userId: USER_ID, front: INTERIM_FRONT, hint: null },
      data: { front: "Conceito central resumido", hint: "Dica resumida" },
    });
  });
});

describe("AC-F53-05: existing hint is never overwritten", () => {
  it("updates only front when the card already has a non-null hint", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue({ front: INTERIM_FRONT, hint: "Dica do usuario" });
    mockPrisma.studyQuestion.findUnique.mockResolvedValue(QUESTION_ROW);
    mockCallAI.mockResolvedValue('{"front": "Conceito central resumido", "hint": "Dica da IA"}');
    mockPrisma.flashcard.updateMany.mockResolvedValue({ count: 1 });

    await processFlashcardSummaryJob(JOB_DATA);

    expect(mockPrisma.flashcard.updateMany).toHaveBeenCalledWith({
      where: { id: FLASHCARD_ID, userId: USER_ID, front: INTERIM_FRONT },
      data: { front: "Conceito central resumido" },
    });
  });
});

describe("AC-F53-06: invalid AI output keeps the interim front", () => {
  it("keeps the interim front when the AI front exceeds 300 chars", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue({ front: INTERIM_FRONT, hint: null });
    mockPrisma.studyQuestion.findUnique.mockResolvedValue(QUESTION_ROW);
    mockCallAI.mockResolvedValue(JSON.stringify({ front: "X".repeat(301), hint: "Dica valida" }));
    mockPrisma.flashcard.updateMany.mockResolvedValue({ count: 1 });

    await processFlashcardSummaryJob(JOB_DATA);

    expect(mockPrisma.flashcard.updateMany).toHaveBeenCalledWith({
      where: { id: FLASHCARD_ID, userId: USER_ID, front: INTERIM_FRONT, hint: null },
      data: { hint: "Dica valida" },
    });
  });

  it("does not update anything when the AI returns invalid JSON", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue({ front: INTERIM_FRONT, hint: null });
    mockPrisma.studyQuestion.findUnique.mockResolvedValue(QUESTION_ROW);
    mockCallAI.mockResolvedValue("isto nao e json");

    await processFlashcardSummaryJob(JOB_DATA);

    expect(mockPrisma.flashcard.updateMany).not.toHaveBeenCalled();
  });

  it("does not update anything when the AI returns an empty response", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue({ front: INTERIM_FRONT, hint: null });
    mockPrisma.studyQuestion.findUnique.mockResolvedValue(QUESTION_ROW);
    mockCallAI.mockResolvedValue("");

    await processFlashcardSummaryJob(JOB_DATA);

    expect(mockPrisma.flashcard.updateMany).not.toHaveBeenCalled();
  });

  it("propagates a network/HTTP failure from callAI so BullMQ retries the job", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue({ front: INTERIM_FRONT, hint: null });
    mockPrisma.studyQuestion.findUnique.mockResolvedValue(QUESTION_ROW);
    mockCallAI.mockRejectedValue(new Error("OpenRouter error 500: boom"));

    await expect(processFlashcardSummaryJob(JOB_DATA)).rejects.toThrow("OpenRouter error 500");
    expect(mockPrisma.flashcard.updateMany).not.toHaveBeenCalled();
  });
});

describe("AC-F53-07: running the same job twice is idempotent", () => {
  it("the second run is a no-op once the front has already been updated", async () => {
    // First run: card still has the interim front.
    mockPrisma.flashcard.findFirst.mockResolvedValueOnce({ front: INTERIM_FRONT, hint: null });
    mockPrisma.studyQuestion.findUnique.mockResolvedValue(QUESTION_ROW);
    mockCallAI.mockResolvedValue('{"front": "Conceito central resumido", "hint": "Dica resumida"}');
    mockPrisma.flashcard.updateMany.mockResolvedValueOnce({ count: 1 });

    await processFlashcardSummaryJob(JOB_DATA);
    expect(mockPrisma.flashcard.updateMany).toHaveBeenCalledTimes(1);

    // Second run: the card's front is no longer the interim one (it was already summarized).
    mockPrisma.flashcard.findFirst.mockResolvedValueOnce({ front: "Conceito central resumido", hint: "Dica resumida" });

    await processFlashcardSummaryJob(JOB_DATA);

    // No AI call and no further update: the compare-and-set guard short-circuits before any write.
    expect(mockCallAI).toHaveBeenCalledTimes(1);
    expect(mockPrisma.flashcard.updateMany).toHaveBeenCalledTimes(1);
  });
});

describe("AC-F53-08: the update always filters by userId (cross-user isolation)", () => {
  it("includes userId in the updateMany where clause even when the payload is well-formed", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue({ front: INTERIM_FRONT, hint: null });
    mockPrisma.studyQuestion.findUnique.mockResolvedValue(QUESTION_ROW);
    mockCallAI.mockResolvedValue('{"front": "Conceito central resumido", "hint": null}');
    mockPrisma.flashcard.updateMany.mockResolvedValue({ count: 0 });

    await processFlashcardSummaryJob({ ...JOB_DATA, userId: "attacker-user" });

    expect(mockPrisma.flashcard.findFirst).toHaveBeenCalledWith({
      where: { id: FLASHCARD_ID, userId: "attacker-user" },
      select: { front: true, hint: true },
    });
    expect(mockPrisma.flashcard.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ userId: "attacker-user" }) }),
    );
  });
});

describe("explanation source priority", () => {
  it("falls back to the correct option's explanation when there is no cachedExplainSummary", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue({ front: INTERIM_FRONT, hint: null });
    mockPrisma.studyQuestion.findUnique.mockResolvedValue({
      ...QUESTION_ROW,
      cachedExplainSummary: null,
      correctOption: "B",
      explanationB: "Explicacao da opcao correta B.",
    });
    mockCallAI.mockResolvedValue('{"front": "Conceito resumido", "hint": null}');
    mockPrisma.flashcard.updateMany.mockResolvedValue({ count: 1 });

    await processFlashcardSummaryJob(JOB_DATA);

    const [prompt] = mockCallAI.mock.calls[0]!;
    expect(prompt).toContain("Explicacao da opcao correta B.");
  });

  it("omits the explanation block entirely when none is available", async () => {
    mockPrisma.flashcard.findFirst.mockResolvedValue({ front: INTERIM_FRONT, hint: null });
    mockPrisma.studyQuestion.findUnique.mockResolvedValue({ ...QUESTION_ROW, cachedExplainSummary: null });
    mockCallAI.mockResolvedValue('{"front": "Conceito resumido", "hint": null}');
    mockPrisma.flashcard.updateMany.mockResolvedValue({ count: 1 });

    await processFlashcardSummaryJob(JOB_DATA);

    const [prompt] = mockCallAI.mock.calls[0]!;
    expect(prompt).not.toContain("EXPLICACAO DA RESPOSTA CORRETA");
  });
});
