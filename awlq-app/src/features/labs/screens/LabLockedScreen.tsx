"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Nimbo } from "@/components/town/Nimbo";
import { PixelCard } from "@/components/ui/pixel-card";
import { REQUIRED_LAB_SLUG } from "../lib/labs";
import "../labs.css";

export function LabLockedScreen({
  title,
  isAuthenticated,
}: {
  title: string;
  isAuthenticated: boolean;
}) {
  const required = `/lab/${REQUIRED_LAB_SLUG}`;
  return (
    <AppLayout credits>
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        <PixelCard className="flex flex-col items-center gap-4 p-6 text-center">
          <Nimbo pose="point" size={120} />
          <p className="lab-chip">
            <Lock size={15} aria-hidden="true" /> Bloqueado
          </p>
          <h1>{title}</h1>
          <p className="text-lg">
            Antes deste lab, crie um orçamento na sua conta AWS. Ele avisa por e-mail quando o gasto
            sobe e evita surpresas na fatura.
          </p>
          <Link href={required} className="lab-link">
            Fazer o lab do orçamento
          </Link>
          {!isAuthenticated && (
            <Link href={`/login?from=${required}`} className="lab-link" data-variant="ghost">
              Entrar para salvar o progresso
            </Link>
          )}
        </PixelCard>
      </main>
    </AppLayout>
  );
}
