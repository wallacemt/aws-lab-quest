import type { ReactNode } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Nimbo, type NimboPose } from "@/components/town/Nimbo";
import { PixelCard } from "@/components/ui/pixel-card";

/** Tela sem conteúdo: o Nimbo mostra a situação e o texto explica. */
export function TownState({
  pose,
  role,
  children,
}: {
  pose: NimboPose;
  role?: "alert" | "status";
  children: ReactNode;
}) {
  return (
    <AppLayout>
      <PixelCard className="mx-auto mt-8 w-[min(100%-2rem,32rem)]">
        <div role={role} className="flex flex-col items-center gap-4 px-2 py-6 text-center">
          <span className="animate-bounce-slow motion-reduce:animate-none">
            <Nimbo pose={pose} size={148} />
          </span>
          {children}
        </div>
      </PixelCard>
    </AppLayout>
  );
}
