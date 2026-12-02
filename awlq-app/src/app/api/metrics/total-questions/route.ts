import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const value = await prisma.studyQuestion.count({ where: { active: true } });
  return NextResponse.json({ value });
}
