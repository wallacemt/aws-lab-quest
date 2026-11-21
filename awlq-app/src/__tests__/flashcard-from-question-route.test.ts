/**
 * F5 — POST /api/retention/flashcards/manage with sourceQuestionId.
 *
 * F5.1 (AC-33, AC-35): sourceQuestionId accepted; unknown id -> 400.
 * F5.3c (AC-F53-02): summary job enqueued only when the enunciado didn't fit
 *   `front` and the client accepted the server-truncated value unedited.
 * F5.4 / INF-02 (AC-34, AC-54): the 409 "already exists" lookup and
 *   `hasAutoCard` always filter by the session's userId, never only by
 *   sourceQuestionId — proven with two distinct users below.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockRequireApprovedUser, mockPrisma } = vi.hoisted(() => {
  const mockRequireApprovedUser = vi.fn();
  const mockPrisma = {
    flashcard: { create: vi.fn(), findFirst: vi.fn() },
    studyQuestion: { findUnique: vi.fn() },
    workerTrigger: { create: vi.fn() },
    $transaction: vi.fn(),
  };
  // $transaction just runs the callback against the same mock object — its
  // methods (flashcard.create, workerTrigger.create) are what the real tx
  // client would expose, so assertions below target mockPrisma directly.
  mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => unknown) => cb(mockPrisma));
  return { mockRequireApprovedUser, mockPrisma };
});

vi.mock("@/lib/user-auth", () => ({ requireApprovedUser: mockRequireApprovedUser }));
vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

import { POST } from "@/app/api/retention/flashcards/manage/route";
import { buildFlashcardFront } from "@/features/retention/lib/flashcard-seed";
import { FlashcardSource } from "@prisma/client";

type Row = { id: string; userId: string; sourceQuestionId: string | null; source: string; front: string; back: string };

/**
 * In-memory stand-in for the `Flashcard` table, enforcing the same
 * @@unique([userId, sourceQuestionId, source]) the real Postgres constraint
 * does, and the same userId-scoped lookups the route is required to use
 * (F5.4). This lets AC-54 (two users, same question) be proven against the
 * real route handler instead of a reimplementation.
 */
function installFakeFlashcardStore() {
  const rows: Row[] = [];
  let nextId = 1;

  mockPrisma.flashcard.create.mockImplementation(async ({ data }: { data: Partial<Row> & { userId: string; source: string } }) => {
    const sourceQuestionId = data.sourceQuestionId ?? null;
    const isDuplicate = rows.some(
      (r) => r.userId === data.userId && r.sourceQuestionId === sourceQuestionId && r.source === data.source && sourceQuestionId !== null,
    );
    if (isDuplicate) throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });

    const row: Row = {
      id: `card-${nextId++}`,
      userId: data.userId,
      sourceQuestionId,
      source: data.source,
      front: data.front ?? "",
      back: data.back ?? "",
    };
    rows.push(row);
    return row;
  });

  mockPrisma.flashcard.findFirst.mockImplementation(
    async ({ where }: { where: { userId: string; sourceQuestionId: string | null; source?: string | { not: string } } }) => {
      const match = rows.find((r) => {
        if (r.userId !== where.userId || r.sourceQuestionId !== where.sourceQuestionId) return false;
        if (where.source && typeof where.source === "object") return r.source !== where.source.not;
        if (where.source) return r.source === where.source;
        return true;
      });
      return match ?? null;
    },
  );

  return rows;
}

function makeRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost/api/retention/flashcards/manage", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}

const USER_A = "user-a";
const USER_B = "user-b";
const QUESTION_ID = "question-1";
const SHORT_STATEMENT = "O que e uma VPC?";
// Realistic long enunciado: short words separated by spaces, so no run of
// 64+ characters looks like a blob token (see flashcard-seed.test.ts).
const LONG_STATEMENT = "Uma empresa precisa migrar sua carga de trabalho critica para a nuvem AWS com alta disponibilidade. ".repeat(5);

beforeEach(() => {
  vi.clearAllMocks();
  mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => unknown) => cb(mockPrisma));
  mockRequireApprovedUser.mockResolvedValue({ user: { id: USER_A }, response: null });
});

describe("F5.1 — sourceQuestionId accepted on create", () => {
  it("AC-33: creates a USER_CREATED card with sourceQuestionId set, 201", async () => {
    installFakeFlashcardStore();
    mockPrisma.studyQuestion.findUnique.mockResolvedValue({ statement: SHORT_STATEMENT });

    const res = await POST(makeRequest({ front: SHORT_STATEMENT, back: "Resposta: VPC", sourceQuestionId: QUESTION_ID }));
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.card.source).toBe(FlashcardSource.USER_CREATED);
    expect(body.card.sourceQuestionId).toBe(QUESTION_ID);
    expect(body.summaryQueued).toBe(false);
  });

  it("AC-35: unknown sourceQuestionId -> 400, no card created", async () => {
    installFakeFlashcardStore();
    mockPrisma.studyQuestion.findUnique.mockResolvedValue(null);

    const res = await POST(makeRequest({ front: "front", back: "back", sourceQuestionId: "missing-question" }));

    expect(res.status).toBe(400);
    expect(mockPrisma.flashcard.create).not.toHaveBeenCalled();
  });

  it("AC-35: without sourceQuestionId, legacy behavior is unchanged", async () => {
    installFakeFlashcardStore();

    const res = await POST(makeRequest({ front: "front", back: "back" }));
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.card.sourceQuestionId).toBeNull();
    expect(mockPrisma.studyQuestion.findUnique).not.toHaveBeenCalled();
    expect(mockPrisma.workerTrigger.create).not.toHaveBeenCalled();
    expect(body).not.toHaveProperty("summaryQueued");
  });
});

describe("F5.3c — summary job enqueued only for an unedited, truncated front (AC-F53-02)", () => {
  it("enqueues exactly one WorkerTrigger when the front equals the server-truncated interim front", async () => {
    installFakeFlashcardStore();
    mockPrisma.studyQuestion.findUnique.mockResolvedValue({ statement: LONG_STATEMENT });
    const { front: interimFront, truncated } = buildFlashcardFront(LONG_STATEMENT);
    expect(truncated).toBe(true);

    const res = await POST(makeRequest({ front: interimFront, back: "back", sourceQuestionId: QUESTION_ID }));
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.summaryQueued).toBe(true);
    expect(mockPrisma.workerTrigger.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.workerTrigger.create).toHaveBeenCalledWith({
      data: {
        action: "summarize-flashcard",
        source: "flashcard_create",
        payload: { flashcardId: body.card.id, userId: USER_A, questionId: QUESTION_ID, interimFront },
      },
    });
  });

  it("does not enqueue when the user edited the front instead of accepting the truncated one", async () => {
    installFakeFlashcardStore();
    mockPrisma.studyQuestion.findUnique.mockResolvedValue({ statement: LONG_STATEMENT });

    const res = await POST(makeRequest({ front: "O usuario reescreveu o front inteiro", back: "back", sourceQuestionId: QUESTION_ID }));
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.summaryQueued).toBe(false);
    expect(mockPrisma.workerTrigger.create).not.toHaveBeenCalled();
  });

  it("does not enqueue when the statement already fits front (no truncation)", async () => {
    installFakeFlashcardStore();
    mockPrisma.studyQuestion.findUnique.mockResolvedValue({ statement: SHORT_STATEMENT });

    const res = await POST(makeRequest({ front: SHORT_STATEMENT, back: "back", sourceQuestionId: QUESTION_ID }));
    const body = await res.json();

    expect(body.summaryQueued).toBe(false);
    expect(mockPrisma.workerTrigger.create).not.toHaveBeenCalled();
  });
});

describe("F5.4 / INF-02 — duplicate lookup and hasAutoCard are always scoped by session userId (AC-34, AC-54)", () => {
  it("AC-34: a second POST by the same user for the same question returns 409 with that user's own card", async () => {
    const rows = installFakeFlashcardStore();
    mockPrisma.studyQuestion.findUnique.mockResolvedValue({ statement: SHORT_STATEMENT });

    const first = await POST(makeRequest({ front: SHORT_STATEMENT, back: "back", sourceQuestionId: QUESTION_ID }));
    expect(first.status).toBe(201);

    const second = await POST(makeRequest({ front: SHORT_STATEMENT, back: "outra resposta", sourceQuestionId: QUESTION_ID }));
    const secondBody = await second.json();

    expect(second.status).toBe(409);
    expect(secondBody.card.userId).toBe(USER_A);
    expect(rows).toHaveLength(1);
  });

  it("does not return 409 with a null card if a conflicting row disappears before lookup", async () => {
    installFakeFlashcardStore();
    mockPrisma.studyQuestion.findUnique.mockResolvedValue({ statement: SHORT_STATEMENT });
    mockPrisma.flashcard.create.mockRejectedValueOnce(Object.assign(new Error("Unique constraint failed"), { code: "P2002" }));
    mockPrisma.flashcard.findFirst.mockResolvedValueOnce(null);

    await expect(POST(makeRequest({ front: SHORT_STATEMENT, back: "back", sourceQuestionId: QUESTION_ID })))
      .rejects.toMatchObject({ code: "P2002" });
  });

  it("AC-54: user A creating a card for Q is unaffected by user B's existing cards for the same Q", async () => {
    const rows = installFakeFlashcardStore();
    mockPrisma.studyQuestion.findUnique.mockResolvedValue({ statement: SHORT_STATEMENT });

    // Seed user B with both a manual card and an automatic one for the same question.
    rows.push(
      { id: "card-b-manual", userId: USER_B, sourceQuestionId: QUESTION_ID, source: FlashcardSource.USER_CREATED, front: "B front", back: "B back" },
      { id: "card-b-auto", userId: USER_B, sourceQuestionId: QUESTION_ID, source: FlashcardSource.WRONG_ANSWER, front: "B auto front", back: "B auto back" },
    );

    const res = await POST(makeRequest({ front: SHORT_STATEMENT, back: "A back", sourceQuestionId: QUESTION_ID }));
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.card.userId).toBe(USER_A);
    expect(body.hasAutoCard).toBe(false);
    // Nothing from user B's cards leaked into the response.
    expect(JSON.stringify(body)).not.toContain(USER_B);
    expect(JSON.stringify(body)).not.toContain("card-b-");
  });

  it("hasAutoCard is true when the session user has their own automatic card for the question", async () => {
    const rows = installFakeFlashcardStore();
    mockPrisma.studyQuestion.findUnique.mockResolvedValue({ statement: SHORT_STATEMENT });
    rows.push({ id: "card-a-auto", userId: USER_A, sourceQuestionId: QUESTION_ID, source: FlashcardSource.WRONG_ANSWER, front: "f", back: "b" });

    const res = await POST(makeRequest({ front: SHORT_STATEMENT, back: "back", sourceQuestionId: QUESTION_ID }));
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.hasAutoCard).toBe(true);
  });
});
