import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { saveLabProgress } from "@/features/labs/server/lab-service";
import { requireApprovedUser } from "@/lib/user-auth";

const bodySchema = z.object({ completedSteps: z.array(z.string().max(200)).max(50) });

export async function PUT(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Lista de etapas inválida." }, { status: 400 });
  }

  const { slug } = await params;
  const completedSteps = await saveLabProgress(auth.user.id, slug, parsed.data.completedSteps);
  if (!completedSteps) {
    return NextResponse.json({ error: "Lab não encontrado." }, { status: 404 });
  }
  if (completedSteps === "locked") {
    return NextResponse.json({ error: "Conclua primeiro o lab do orçamento." }, { status: 403 });
  }
  return NextResponse.json({ completedSteps });
}
