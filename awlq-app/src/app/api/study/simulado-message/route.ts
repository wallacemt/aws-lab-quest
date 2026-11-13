import { NextRequest, NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/user-auth";
import { generateSimuladoMessage } from "@/lib/simulado-message";

type Body = {
  userName?: string;
  certificationCode?: string;
  scorePercent?: number;
  passed?: boolean;
  correctAnswers?: number;
  totalQuestions?: number;
  bestArea?: string | null;
  weakestArea?: string | null;
};

export async function POST(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  const body = (await request.json().catch(() => ({}))) as Body;

  const score = typeof body.scorePercent === "number" ? body.scorePercent : 0;
  const passed = body.passed ?? score >= 70;
  const message = await generateSimuladoMessage({
    userName: typeof body.userName === "string" ? body.userName : "estudante",
    certificationCode: body.certificationCode,
    scorePercent: score,
    passed,
    correctAnswers: body.correctAnswers ?? 0,
    totalQuestions: body.totalQuestions ?? 0,
    bestArea: body.bestArea ?? null,
    weakestArea: body.weakestArea ?? null,
  });
  return NextResponse.json({ message });
}
