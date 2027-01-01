import { NextRequest, NextResponse } from "next/server";
import { completeLab } from "@/features/labs/server/lab-service";
import { requireApprovedUser } from "@/lib/user-auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await requireApprovedUser(request);
  if (auth.response) return auth.response;

  const { slug } = await params;
  const result = await completeLab(auth.user, slug);
  if (result.status === "not-found") {
    return NextResponse.json({ error: "Lab não encontrado." }, { status: 404 });
  }
  if (result.status === "locked") {
    return NextResponse.json({ error: "Conclua primeiro o lab do orçamento." }, { status: 403 });
  }
  if (result.status === "incomplete") {
    return NextResponse.json(
      { error: "Marque todas as etapas, incluindo a limpeza." },
      { status: 409 },
    );
  }
  return NextResponse.json(result, { status: result.status === "completed" ? 201 : 200 });
}
