"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AppEntry, HomeConfig } from "@/app/api/admin/home-config/route";
import { AppLayout } from "@/components/layout/AppLayout";
import { fetchDailyQuiz } from "@/features/daily-quiz/services/daily-quiz-api";
import { HomeBoard } from "@/features/utils/components/home/HomeBoard";
import { PlaceCard } from "@/features/utils/components/home/PlaceCard";
import { StreetScene } from "@/features/utils/components/home/StreetScene";
import { getCertWelcomeHeadline } from "@/features/utils/data/cert-welcome-messages";
import {
  ADVENTURE_MODES,
  RETENTION_MODES,
  STUDY_MODES,
  TOOLS_MODES,
  type GameMode,
} from "@/features/utils/home-apps";
import { DAILY_QUIZ_MODE, JORNADA_MODE, pickNextSteps } from "@/features/utils/home-places";
import { useRealtimeChannel } from "@/hooks/useRealtimeLeaderboard";
import { useUserProfile } from "@/hooks/useUserProfile";
import { HOME_CONFIG_REALTIME_CHANNEL, HOME_CONFIG_REALTIME_EVENT } from "@/lib/realtime-constants";
import "@/features/utils/components/home/home.css";

type VisibleCard = { mode: GameMode; highlighted: boolean };

// Returns modes that are enabled, sorted by admin-assigned order.
// Falls back to original order when no config is loaded yet.
function getVisible(modes: GameMode[], config: AppEntry[]): VisibleCard[] {
  if (config.length === 0) {
    return modes.map((m) => ({ mode: m, highlighted: false }));
  }
  const entryMap = new Map(config.map((e) => [e.id, e]));
  return modes
    .filter((m) => entryMap.get(m.id)?.enabled !== false)
    .sort((a, b) => (entryMap.get(a.id)?.order ?? 999) - (entryMap.get(b.id)?.order ?? 999))
    .map((m) => ({ mode: m, highlighted: entryMap.get(m.id)?.highlighted ?? false }));
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { credentials: "include" });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

type Today = {
  // "hidden" enquanto o usuário não tem badge de certificação (regra do servidor).
  quiz: "hidden" | "available" | "done";
  flashcardsDue: number;
  streak: { streakDays: number; studiedToday: boolean } | null;
};

async function fetchToday(): Promise<Today> {
  const [quiz, flashcards, streak] = await Promise.all([
    fetchDailyQuiz().catch(() => null),
    getJson<{ dueTotal?: number }>("/api/retention/flashcards"),
    getJson<{ streakDays: number; studiedToday: boolean }>("/api/study/streak"),
  ]);
  return {
    quiz: !quiz || quiz.locked ? "hidden" : quiz.completed ? "done" : "available",
    flashcardsDue: flashcards?.dueTotal ?? 0,
    streak,
  };
}

export function HomeScreen() {
  const { profile, hydrated } = useUserProfile();
  const [showJornada, setShowJornada] = useState(false);
  const [config, setConfig] = useState<AppEntry[]>([]);
  const [today, setToday] = useState<Today | null>(null);

  const headline = useMemo(
    () => getCertWelcomeHeadline(profile.certificationPresetCode),
    [profile.certificationPresetCode],
  );

  const fetchConfig = useCallback(() => {
    void getJson<HomeConfig>("/api/admin/home-config").then((data) => {
      if (data?.apps) setConfig(data.apps);
    });
  }, []);

  // Pushed via Supabase Realtime instead of polled — the admin PATCH already
  // broadcasts on this channel (publishHomeConfigUpdatedEvent), it just had no subscriber.
  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);
  useRealtimeChannel(HOME_CONFIG_REALTIME_CHANNEL, HOME_CONFIG_REALTIME_EVENT, fetchConfig);

  useEffect(() => {
    void getJson<{ totalCount?: number }>("/api/study/jornada?count=true").then((data) => {
      if ((data?.totalCount ?? 0) >= 5) setShowJornada(true);
    });
  }, []);

  // Refetch on focus too — otherwise completing the quiz and navigating back
  // (without a full remount) leaves the home showing stale "available" state.
  useEffect(() => {
    const refresh = () => void fetchToday().then(setToday);
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  const study = getVisible(STUDY_MODES, config);
  const retention = getVisible(RETENTION_MODES, config);
  const adventure = getVisible(ADVENTURE_MODES, config);
  const tools = getVisible(TOOLS_MODES, config);
  const visible = [...study, ...retention, ...adventure, ...tools];
  const enabled = visible.map(({ mode }) => mode.id);

  if (today && today.quiz !== "hidden") {
    retention.push({ mode: DAILY_QUIZ_MODE, highlighted: false });
  }
  if (showJornada) adventure.push({ mode: JORNADA_MODE, highlighted: false });

  const steps =
    today &&
    pickNextSteps({
      quizAvailable: today.quiz === "available",
      flashcardsDue: today.flashcardsDue,
      streak: today.streak,
      enabled,
      highlighted: visible.filter((card) => card.highlighted).map(({ mode }) => mode.id),
    });

  return (
    <AppLayout credits>
      <main className="home">
        <StreetScene enabled={enabled} greeting="Por onde começamos?" />
        <div className="home-body">
          <HomeBoard
            name={profile.name}
            headline={headline}
            totalXp={hydrated ? (profile.totalXp ?? 0) : null}
            streakDays={today?.streak?.streakDays ?? null}
            steps={steps}
          />
          <Places title="Modos de estudo" cards={study} />
          <Places title="Retenção de conhecimento" cards={retention} />
          <Places title="Aventura e desafios" cards={adventure} />
          <Places title="Ferramentas" cards={tools} />
        </div>
      </main>
    </AppLayout>
  );
}

function Places({ title, cards }: { title: ReactNode; cards: VisibleCard[] }) {
  if (cards.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <div className="home-places">
        {cards.map(({ mode, highlighted }) => (
          <PlaceCard
            key={mode.id}
            mode={mode}
            badge={highlighted ? "Destaque" : mode.id === "simulado" ? "Popular" : undefined}
          />
        ))}
      </div>
    </section>
  );
}
