import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { LabDetailScreen } from "@/features/labs/screens/LabDetailScreen";
import { LabLockedScreen } from "@/features/labs/screens/LabLockedScreen";
import { getPublishedLab, isLabLocked } from "@/features/labs/server/lab-service";
import { auth } from "@/lib/auth";

export default async function LabDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const lab = await getPublishedLab(slug, session?.user.id);
  if (!lab) notFound();
  // O passo a passo de um lab bloqueado nem chega ao navegador.
  if (await isLabLocked(slug, session?.user.id)) {
    return <LabLockedScreen title={lab.title} isAuthenticated={Boolean(session)} />;
  }
  return <LabDetailScreen lab={lab} />;
}
