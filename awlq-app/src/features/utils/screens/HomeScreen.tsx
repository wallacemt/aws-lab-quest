"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { AppEntry } from "@/app/api/admin/home-config/route";
import { AppLayout } from "@/components/layout/AppLayout";
import { HomeBoard } from "@/features/utils/components/home/HomeBoard";
import { JornadaBanner } from "@/features/utils/components/home/JornadaBanner";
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
import { DAILY_QUIZ_MODE, pickNextSteps } from "@/features/utils/home-places";
import {
  fetchHomeApps,
  fetchJornadaCount,
  fetchToday,
  type Today,
} from "@/features/utils/services/home-api";
import { useRealtimeChannel } from "@/hooks/useRealtimeLeaderboard";
import { useUserProfile } from "@/hooks/useUserProfile";
import { HOME_CONFIG_REALTIME_CHANNEL, HOME_CONFIG_REALTIME_EVENT } from "@/lib/realtime-constants";
import "@/features/utils/components/home/home.css";

/** Com menos packs que isso a tela da Jornada fica indisponível. */
const JORNADA_MIN_STAGES = 5;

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

export function HomeScreen() {
  const { profile, hydrated } = useUserProfile();
  const [jornadaStages, setJornadaStages] = useState(0);
  const [config, setConfig] = useState<AppEntry[]>([]);
  const [today, setToday] = useState<Today | null>(null);
  // Só a consulta mais recente vale: uma resposta atrasada não sobrescreve dados novos.
  const configRun = useRef(0);
  const todayRun = useRef(0);
  const lastToday = useRef<Today | null>(null);

  const headline = useMemo(
    () => getCertWelcomeHeadline(profile.certificationPresetCode),
    [profile.certificationPresetCode],
  );

  const fetchConfig = useCallback(() => {
    const run = ++configRun.current;
    void fetchHomeApps().then((apps) => {
      if (apps && run === configRun.current) setConfig(apps);
    });
  }, []);

  // Pushed via Supabase Realtime instead of polled — the admin PATCH already
  // broadcasts on this channel (publishHomeConfigUpdatedEvent), it just had no subscriber.
  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);
  useRealtimeChannel(HOME_CONFIG_REALTIME_CHANNEL, HOME_CONFIG_REALTIME_EVENT, fetchConfig);

  useEffect(() => {
    void fetchJornadaCount().then(setJornadaStages);
  }, []);

  const refreshToday = useCallback(() => {
    const run = ++todayRun.current;
    void fetchToday(lastToday.current).then((next) => {
      if (run !== todayRun.current) return;
      lastToday.current = next;
      setToday(next);
    });
  }, []);

  // Refetch on focus too — otherwise completing the quiz and navigating back
  // (without a full remount) leaves the home showing stale "available" state.
  useEffect(() => {
    refreshToday();
    window.addEventListener("focus", refreshToday);
    return () => window.removeEventListener("focus", refreshToday);
  }, [refreshToday]);

  const study = getVisible(STUDY_MODES, config);
  const retention = getVisible(RETENTION_MODES, config);
  // Sem desafio aberto não há o que clicar: some da praça, dos cartões e das sugestões.
  const adventure = getVisible(ADVENTURE_MODES, config).filter(
    ({ mode }) => mode.id !== "desafio-semanal" || today?.weeklyChallenge,
  );
  const tools = getVisible(TOOLS_MODES, config);
  const visible = [...study, ...retention, ...adventure, ...tools];
  const enabled = visible.map(({ mode }) => mode.id);

  if (today && today.quiz !== "hidden") {
    retention.push({ mode: DAILY_QUIZ_MODE, highlighted: false });
  }

  const steps =
    today &&
    pickNextSteps({
      quizAvailable: today.quiz === "available",
      flashcardsDue: today.flashcardsDue,
      streak: today.streak,
      enabled,
      highlighted: visible.filter((card) => card.highlighted).map(({ mode }) => mode.id),
      studyPaused: Boolean(profile.studyPauseAt),
    });

  const homeStudy = profile.studyPauseAt
    ? [...study, ...retention.filter(({ mode }) => mode.id === "quiz-diario")].sort(
        (a, b) => Number(b.mode.id === "quiz-diario") - Number(a.mode.id === "quiz-diario"),
      )
    : study;
  const homeRetention = profile.studyPauseAt ? [] : retention;
  const homeAdventure = adventure;
  const homeTools = tools;

  return (
    <AppLayout credits>
      <main className="home">
        <StreetScene enabled={enabled} greeting="Por onde começamos?" />
        <div className="home-body">
          {profile.studyPauseAt && (
            <p className="home-pause" role="status">
              Em pausa entre certificações.{" "}
              <Link href="/profile" className="home-retry">
                Sair da pausa
              </Link>
            </p>
          )}
          <HomeBoard
            name={profile.name}
            headline={headline}
            loading={!hydrated}
            // Perfil carregado sempre tem username. Sem ele, o XP 0 é só o valor inicial.
            totalXp={profile.username ? profile.totalXp : undefined}
            streakDays={today?.streak?.streakDays ?? null}
            steps={steps}
            failed={today?.failed ?? false}
            onRetry={refreshToday}
          />
          {!profile.studyPauseAt && jornadaStages >= JORNADA_MIN_STAGES && (
            <JornadaBanner stages={jornadaStages} />
          )}
          <Places
            title="Modos de estudo"
            cards={homeStudy}
            paused={Boolean(profile.studyPauseAt)}
          />
          <Places
            title="Retenção de conhecimento"
            cards={homeRetention}
            paused={Boolean(profile.studyPauseAt)}
          />
          <Places
            title="Aventura e desafios"
            cards={homeAdventure}
            paused={Boolean(profile.studyPauseAt)}
          />
          <Places title="Ferramentas" cards={homeTools} paused={Boolean(profile.studyPauseAt)} />
        </div>
      </main>
    </AppLayout>
  );
}

function Places({
  title,
  cards,
  paused = false,
}: {
  title: string;
  cards: VisibleCard[];
  paused?: boolean;
}) {
  if (cards.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <div className="home-places">
        {cards.map(({ mode, highlighted }) => (
          <PlaceCard
            key={mode.id}
            mode={mode}
            badge={
              paused
                ? undefined
                : highlighted
                  ? "Destaque"
                  : mode.id === "simulado"
                    ? "Popular"
                    : undefined
            }
          />
        ))}
      </div>
    </section>
  );
}
