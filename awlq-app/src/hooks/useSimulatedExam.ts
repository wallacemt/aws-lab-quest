"use client";

import { useEffect, useMemo } from "react";
import { useSimulatedExamStore } from "@/stores/simulatedExamStore";
import { useAuth } from "@/hooks/useAuth";

let tickerId: number | null = null;
let tickerSubscribers = 0;

export function useSimulatedExam() {
  const { isAuthenticated, isPending } = useAuth();
  const {
    hydrated,
    session,
    draft,
    setDraft,
    restoredFromStorage,
    nowMs,
    hydrate,
    setNowMs,
    startSession,
    submitSession,
    clearSession,
    pauseSession,
    resumeSession,
    acknowledgeRestoredSession,
  } = useSimulatedExamStore();

  useEffect(() => {
    if (!hydrated && !isPending) {
      void hydrate(isAuthenticated);
    }
  }, [hydrate, hydrated, isAuthenticated, isPending]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    tickerSubscribers += 1;

    if (tickerId == null) {
      tickerId = window.setInterval(() => setNowMs(Date.now()), 1000);
    }

    return () => {
      tickerSubscribers = Math.max(0, tickerSubscribers - 1);
      if (tickerSubscribers === 0 && tickerId != null) {
        window.clearInterval(tickerId);
        tickerId = null;
      }
    };
  }, [hydrated, setNowMs]);

  const isPaused = Boolean(session?.pausedAt);

  const remainingSeconds = useMemo(() => {
    if (!session) return 0;
    if (session.timerMode === "NONE") return 0;
    if (isPaused && session.timerMode !== "COUNTUP_FREE") return session.pausedRemainingSeconds ?? 0;
    if (session.timerMode === "COUNTUP_FREE") return Math.max(0, Math.floor(((isPaused ? new Date(session.pausedAt!).getTime() : nowMs) - new Date(session.startedAt).getTime()) / 1000));
    if (nowMs === 0) {
      const startedAtMs = new Date(session.startedAt).getTime();
      const endsAtMs = new Date(session.endsAt).getTime();
      return Math.max(0, Math.floor((endsAtMs - startedAtMs) / 1000));
    }
    const endsAtMs = new Date(session.endsAt).getTime();
    return Math.max(0, Math.floor((endsAtMs - nowMs) / 1000));
  }, [isPaused, nowMs, session]);

  const isActive = Boolean(session && !session.submittedAt && (session.timerMode !== "COUNTDOWN_LOCK" || remainingSeconds > 0));

  return {
    hydrated,
    session,
    draft,
    setDraft,
    restoredFromStorage,
    isActive,
    isPaused,
    remainingSeconds,
    startSession,
    submitSession,
    clearSession,
    pauseSession,
    resumeSession,
    acknowledgeRestoredSession,
  };
}
