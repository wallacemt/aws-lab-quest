import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const value = await prisma.studySessionHistory.count({ where: { sessionType: "SIMULADO", anonymized: false } });
  return NextResponse.json({ value });
}
