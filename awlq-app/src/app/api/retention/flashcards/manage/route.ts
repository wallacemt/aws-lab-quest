import { NextRequest, NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/user-auth";
import { prisma } from "@/lib/prisma";
import { FlashcardSource } from "@prisma/client";
import { buildFlashcardFront } from "@/features/retention/lib/flashcard-seed";

const MY_CARDS_LIMIT = 200;

const FRONT_MAX_LENGTH = 300;
const BACK_MAX_LENGTH = 2000;
const HINT_MAX_LENGTH = 300;
const TOPIC_MAX_LENGTH = 100;
const SOURCE_QUESTION_ID_MAX_LENGTH = 64;

type CreateBody = {
  front?: unknown;
  back?: unknown;
  hint?: unknown;
  awsServiceId?: unknown;
  topic?: unknown;
  sourceQuestionId?: unknown;
};

/**
 * Finds the user's own existing card for a question (409 body) or checks
 * whether a system-generated card already exists for it (`hasAutoCard`).
 * Both queries filter by `userId` from the session in addition to
 * `sourceQuestionId` — F5.4 / INF-02: looking up only by `sourceQuestionId`
 * would leak another user's card (existence and content).
 */
async function findOwnCardForQuestion(userId: string, sourceQuestionId: string) {
  return prisma.flashcard.findFirst({
    where: { userId, sourceQuestionId, source: FlashcardSource.USER_CREATED },
  });
}

async function hasAutoCardForQuestion(userId: string, sourceQuestionId: string): Promise<boolean> {
  const autoCard = await prisma.flashcard.findFirst({
    where: { userId, sourceQuestionId, source: { not: FlashcardSource.USER_CREATED } },
    select: { id: true },
  });
  return autoCard !== null;
}

/**
 * GET /api/retention/flashcards/manage
 * Lists every flashcard the user owns (user-created + system-generated from
 * errors/reviews), for the "manage my flashcards" panel — a browser over the
 * whole review pipeline, not just user-authored cards. Not the due-review
 * queue — see GET /api/retention/flashcards for that.
 */
export async function GET(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  const cards = await prisma.flashcard.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "desc" },
    take: MY_CARDS_LIMIT,
  });

  return NextResponse.json({ cards });
}

/**
 * POST /api/retention/flashcards/manage
 * Creates a personal flashcard (source = USER_CREATED). Enters the SM-2
 * schedule immediately via the model's defaults (dueAt = now).
 */
export async function POST(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  let body: CreateBody;
  try {
    body = (await request.json()) as CreateBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body.front !== "string" || typeof body.back !== "string") {
    return NextResponse.json({ error: "front e back sao obrigatorios." }, { status: 400 });
  }

  const front = body.front.trim();
  const back = body.back.trim();

  if (!front || !back) {
    return NextResponse.json({ error: "front e back nao podem ser vazios." }, { status: 400 });
  }
  if (front.length > FRONT_MAX_LENGTH || back.length > BACK_MAX_LENGTH) {
    return NextResponse.json(
      { error: `front deve ter no maximo ${FRONT_MAX_LENGTH} caracteres e back no maximo ${BACK_MAX_LENGTH}.` },
      { status: 400 },
    );
  }

  const hint = typeof body.hint === "string" ? body.hint.trim().slice(0, HINT_MAX_LENGTH) || null : null;
  const topic = typeof body.topic === "string" ? body.topic.trim().slice(0, TOPIC_MAX_LENGTH) || null : null;
  const awsServiceId = typeof body.awsServiceId === "string" && body.awsServiceId ? body.awsServiceId : null;

  let sourceQuestionId: string | null = null;
  if (body.sourceQuestionId !== undefined) {
    if (
      typeof body.sourceQuestionId !== "string" ||
      !body.sourceQuestionId.trim() ||
      body.sourceQuestionId.length > SOURCE_QUESTION_ID_MAX_LENGTH
    ) {
      return NextResponse.json({ error: "sourceQuestionId invalido." }, { status: 400 });
    }
    sourceQuestionId = body.sourceQuestionId.trim();
  }

  // Loaded upfront (not just relied on via the P2003 catch below) because the
  // F5.3 summary-queue decision (see the F5.3 addendum, §4) needs the
  // question's statement to recompute the interim front server-side.
  let question: { statement: string } | null = null;
  if (sourceQuestionId) {
    question = await prisma.studyQuestion.findUnique({
      where: { id: sourceQuestionId },
      select: { statement: true },
    });
    if (!question) {
      return NextResponse.json({ error: "sourceQuestionId invalido." }, { status: 400 });
    }
  }

  try {
    let summaryQueued = false;

    const card = await prisma.$transaction(async (tx) => {
      const created = await tx.flashcard.create({
        data: {
          userId: auth.user.id,
          front,
          back,
          hint,
          topic,
          awsServiceId,
          sourceQuestionId,
          source: FlashcardSource.USER_CREATED,
        },
      });

      // F5.3 addendum §4: only enqueue the AI summary job when the enunciado
      // was too long to fit `front` AND the user accepted the server-computed
      // truncated front unedited. If they rewrote it, their text is the card.
      if (sourceQuestionId && question) {
        const { front: interimFront, truncated } = buildFlashcardFront(question.statement);
        if (truncated && front === interimFront) {
          await tx.workerTrigger.create({
            data: {
              action: "summarize-flashcard",
              source: "flashcard_create",
              payload: { flashcardId: created.id, userId: auth.user.id, questionId: sourceQuestionId, interimFront },
            },
          });
          summaryQueued = true;
        }
      }

      return created;
    });

    const hasAutoCard = sourceQuestionId ? await hasAutoCardForQuestion(auth.user.id, sourceQuestionId) : undefined;

    return NextResponse.json({
      card,
      ...(hasAutoCard !== undefined ? { hasAutoCard } : {}),
      ...(sourceQuestionId ? { summaryQueued } : {}),
    }, { status: 201 });
  } catch (err) {
    // P2002: unique([userId, sourceQuestionId, source]) violation — a USER_CREATED
    // card for this question already exists for this user.
    if (typeof err === "object" && err !== null && "code" in err && err.code === "P2002" && sourceQuestionId) {
      const existing = await findOwnCardForQuestion(auth.user.id, sourceQuestionId);
      if (!existing) throw err;
      const hasAutoCard = await hasAutoCardForQuestion(auth.user.id, sourceQuestionId);
      return NextResponse.json(
        { error: "Flashcard ja existe para esta questao.", card: existing, hasAutoCard },
        { status: 409 },
      );
    }
    // P2003: invalid awsServiceId or sourceQuestionId foreign key.
    if (typeof err === "object" && err !== null && "code" in err && err.code === "P2003") {
      return NextResponse.json({ error: "awsServiceId ou sourceQuestionId invalido." }, { status: 400 });
    }
    throw err;
  }
}
