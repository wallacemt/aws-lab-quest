import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { LabDetailScreen } from "@/features/labs/screens/LabDetailScreen";
import { getPublishedLab } from "@/features/labs/server/lab-service";
import { auth } from "@/lib/auth";

export default async function LabDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const lab = await getPublishedLab(slug, session?.user.id);
  if (!lab) notFound();
  return <LabDetailScreen lab={lab} />;
}
