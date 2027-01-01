import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LabCatalogScreen } from "@/features/labs/screens/LabCatalogScreen";
import { listPublishedLabs } from "@/features/labs/server/lab-service";
import { auth } from "@/lib/auth";

export default async function LabPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Links antigos de revisão abriam aqui a tela de colar um lab.
  const { focus, labText } = await searchParams;
  if (typeof focus === "string" || typeof labText === "string") {
    const query = new URLSearchParams();
    if (typeof focus === "string") query.set("focus", focus);
    if (typeof labText === "string") query.set("labText", labText);
    redirect(`/lab/colar?${query}`);
  }

  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  return <LabCatalogScreen labs={await listPublishedLabs(session?.user.id)} />;
}
