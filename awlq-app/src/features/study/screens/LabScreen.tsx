"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppLayout } from "@/components/layout/AppLayout";
import { SetupPanel } from "@/components/ui/setup-panel";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { useQuest } from "@/hooks/useQuest";
import { useUserProfile } from "@/hooks/useUserProfile";
import { extractBoardTitle } from "@/lib/retro";
import { STORAGE_KEYS } from "@/lib/storage";
import { Task } from "@/lib/types";
import { FeatureHelpButton } from "@/components/ui/feature-help-button";

type QuestDraft = {
  theme: string;
  labText: string;
};

export function LabScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, setProfile, hydrated } = useUserProfile();
  const { startQuest, activeQuest, hydrated: questHydrated } = useQuest();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftHydrated, setDraftHydrated] = useState(false);

  const initialTheme = useMemo(() => profile.favoriteTheme || "games", [profile.favoriteTheme]);
  const [draft, setDraft] = useState<QuestDraft>({ theme: initialTheme, labText: "" });

  useEffect(() => {
    let nextDraft: QuestDraft = { theme: initialTheme, labText: "" };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.draftQuest);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<QuestDraft>;
        nextDraft = {
          theme: String(parsed.theme ?? initialTheme),
          labText: String(parsed.labText ?? ""),
        };
      }
    } catch {
      nextDraft = { theme: initialTheme, labText: "" };
    }

    setDraft(nextDraft);
    setDraftHydrated(true);
  }, [initialTheme]);

  useEffect(() => {
    if (!draftHydrated) {
      return;
    }

    const focus = searchParams.get("focus")?.trim();
    const suggestedLabText = searchParams.get("labText")?.trim();

    if (!focus && !suggestedLabText) {
      return;
    }

    setDraft((prev) => {
      if (suggestedLabText) {
        return { ...prev, labText: suggestedLabText };
      }

      if (focus && !prev.labText.trim()) {
        return {
          ...prev,
          labText: `Criar um lab único para reforçar estes pontos: ${focus}. Inclua etapas práticas, validação e checklist final.`,
        };
      }

      return prev;
    });
  }, [draftHydrated, searchParams]);

  useEffect(() => {
    if (!draftHydrated) return;
    const hasMeaningfulDraft = Boolean(
      draft.labText.trim() || (draft.theme.trim() && draft.theme.trim() !== initialTheme),
    );

    if (!hasMeaningfulDraft) {
      window.localStorage.removeItem(STORAGE_KEYS.draftQuest);
      return;
    }

    window.localStorage.setItem(STORAGE_KEYS.draftQuest, JSON.stringify(draft));
  }, [draft, draftHydrated, initialTheme]);

  const hasQuestInProgress = Boolean(activeQuest && !activeQuest.completed);

  async function handleGenerate(theme: string, labText: string) {
    if (hasQuestInProgress) {
      setError("Finalize a quest atual antes de criar uma nova.");
      return;
    }

    if (!theme || !labText) {
      setError("Preencha tema e texto do laboratório.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme, labText }),
      });

      const data = (await response.json()) as { tasks?: Task[]; error?: string };
      if (!response.ok || !data.tasks) {
        throw new Error(data.error ?? "Falha ao gerar quest");
      }

      startQuest({
        title: extractBoardTitle(labText),
        theme,
        sourceLabText: labText,
        tasks: data.tasks,
      });
      void setProfile({ ...profile, favoriteTheme: theme }).catch(() => void 0);
      router.push("/quest");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Falha ao gerar quest.");
    } finally {
      setLoading(false);
    }
  }

  if (!hydrated || !questHydrated || !draftHydrated) {
    return null;
  }

  return (
    <AppLayout credits>
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 xl:px-8">
        <header>
          <div className="flex items-center gap-2">
            <h1>Colar um lab meu</h1>
            <FeatureHelpButton
              title="Colar um lab"
              description="Cole o enunciado de um lab da AWS e escolha um tema. A IA divide o conteúdo em missões, que você marca uma a uma para ganhar XP."
            />
          </div>
          <p className="mt-2 text-lg text-[var(--pixel-subtext)]">
            Transforme o texto de qualquer lab da AWS em missões.
          </p>
        </header>

        {hasQuestInProgress && (
          <PixelCard className="flex flex-wrap items-center justify-between gap-4 p-6">
            <p className="flex-1 basis-64 text-lg">
              Você já tem uma quest em andamento. Termine essa antes de criar outra.
            </p>
            <PixelButton onClick={() => router.replace("/quest")}>Continuar quest</PixelButton>
          </PixelCard>
        )}

        {!hasQuestInProgress && (
          <SetupPanel
            onGenerate={handleGenerate}
            theme={draft.theme}
            labText={draft.labText}
            onThemeChange={(value) => setDraft((prev) => ({ ...prev, theme: value }))}
            onLabTextChange={(value) => setDraft((prev) => ({ ...prev, labText: value }))}
            loading={loading}
            disabled={false}
          />
        )}

        {error && (
          <PixelCard role="alert" className="!border-[var(--pixel-danger)]">
            <p className="text-base font-bold">{error}</p>
          </PixelCard>
        )}
      </main>
    </AppLayout>
  );
}
