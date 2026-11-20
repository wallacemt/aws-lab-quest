import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { supabase } from "@/lib/supabase";

type RouteContext = { params: Promise<{ certificationId: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  const adminCheck = await requireAdmin(request);
  if (!adminCheck.ok) return adminCheck.response;

  const { certificationId } = await params;
  const certification = await prisma.certificationPreset.findUnique({
    where: { id: certificationId },
    select: { id: true },
  });
  if (!certification) {
    return NextResponse.json({ error: "Certificacao nao encontrada." }, { status: 404 });
  }

  const examGuideFile = await prisma.adminUploadedFile.findFirst({
    where: { certificationPresetId: certification.id, uploadType: "EXAM_GUIDE" },
    orderBy: { createdAt: "desc" },
    select: { storageBucket: true, storagePath: true },
  });
  if (!examGuideFile) {
    return NextResponse.json({ error: "Arquivo do Exam Guide nao encontrado." }, { status: 404 });
  }

  const { data, error } = await supabase.storage
    .from(examGuideFile.storageBucket)
    .createSignedUrl(examGuideFile.storagePath, 3600);
  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "Nao foi possivel gerar a URL do Exam Guide." }, { status: 502 });
  }

  return NextResponse.json({ url: data.signedUrl });
}
