import { NextRequest, NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/user-auth";
import { clearActiveSimuladoSession, getActiveSimuladoSession, setActiveSimuladoSession } from "@/lib/simulado-session";

const MAX_BODY_BYTES = 2 * 1024 * 1024;

export async function GET(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;
  return NextResponse.json({ session: await getActiveSimuladoSession(auth.user.id) });
}

export async function PUT(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) return NextResponse.json({ error: "Sessão muito grande." }, { status: 413 });
  let payload: unknown;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Sessão muito grande." }, { status: 413 });
    }
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object" || !("session" in payload) || !payload.session || !("draft" in payload)) {
    return NextResponse.json({ error: "Sessão inválida." }, { status: 400 });
  }
  const saved = await setActiveSimuladoSession(auth.user.id, payload as Parameters<typeof setActiveSimuladoSession>[1]);
  return saved ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Armazenamento indisponível." }, { status: 503 });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;
  await clearActiveSimuladoSession(auth.user.id);
  return NextResponse.json({ ok: true });
}
