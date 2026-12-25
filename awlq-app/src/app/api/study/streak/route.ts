import { NextRequest, NextResponse } from "next/server";
import { getCurrentStreak } from "@/lib/streak";
import { requireApprovedUser } from "@/lib/user-auth";

export async function GET(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  return NextResponse.json(await getCurrentStreak(auth.user.id));
}
