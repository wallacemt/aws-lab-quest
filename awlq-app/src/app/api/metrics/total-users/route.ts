import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const value = await prisma.user.count({ where: { active: true, accessStatus: "approved" } });
  return NextResponse.json({ value });
}
