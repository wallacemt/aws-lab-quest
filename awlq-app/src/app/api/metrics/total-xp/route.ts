import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [quests, sessions] = await Promise.all([
    prisma.questHistory.aggregate({ _sum: { xp: true } }),
    prisma.studySessionHistory.aggregate({ where: { anonymized: false }, _sum: { gainedXp: true } }),
  ]);
  return NextResponse.json({ value: (quests._sum.xp ?? 0) + (sessions._sum.gainedXp ?? 0) });
}
