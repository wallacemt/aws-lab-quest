"use client";

import { create } from "zustand";
import { STORAGE_KEYS } from "@/lib/storage";
import { SimulatedExamSession } from "@/lib/types";
import { deleteActiveSimuladoSession, fetchActiveSimuladoSession, saveActiveSimuladoSession } from "@/features/study/services/simulado-session";

type SimulatedExamState = {
  session: SimulatedExamSession | null;
  hydrated: boolean;
  restoredFromStorage: boolean;
  nowMs: number;
  authenticated: boolean;
  draft: import("@/lib/types").SimuladoDraft | null;
  hydrate: (authenticated: boolean) => Promise<void>;
  setDraft: (draft: import("@/lib/types").SimuladoDraft | null) => void;
  setNowMs: (value: number) => void;
  startSession: (certificationCode: string, minutes?: number, config?: { timerMode?: SimulatedExamSession["timerMode"]; examStyle?: SimulatedExamSession["examStyle"] }) => void;
  submitSession: () => void;
  clearSession: () => void;
  pauseSession: () => void;
  resumeSession: () => void;
  acknowledgeRestoredSession: () => void;
};

function persistSession(next: SimulatedExamSession | null, authenticated: boolean, draft: import("@/lib/types").SimuladoDraft | null) {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(STORAGE_KEYS.activeSimulatedExam, JSON.stringify(next));
  if (authenticated && next) void saveActiveSimuladoSession({ session: next, draft }).catch(() => undefined);
  if (authenticated && !next) void deleteActiveSimuladoSession().catch(() => undefined);
}

export const useSimulatedExamStore = create<SimulatedExamState>((set, get) => ({
  session: null,
  hydrated: false,
  restoredFromStorage: false,
  nowMs: 0,
  authenticated: false,
  draft: null,
  hydrate: async (authenticated) => {
    if (get().hydrated || typeof window === "undefined") {
      return;
    }

    let parsed: SimulatedExamSession | null = null;
    let draft: import("@/lib/types").SimuladoDraft | null = null;
    let restoredFromStorage = false;

    if (authenticated) {
      try {
        const remote = await fetchActiveSimuladoSession();
        parsed = remote?.session ?? null;
        draft = remote?.draft ?? null;
        if (parsed) window.localStorage.setItem(STORAGE_KEYS.activeSimulatedExam, JSON.stringify(parsed));
        else window.localStorage.removeItem(STORAGE_KEYS.activeSimulatedExam);
        set({ session: parsed, draft, hydrated: true, authenticated, restoredFromStorage: Boolean(parsed), nowMs: Date.now() });
        return;
      } catch {
        // Keep the signed-in session usable if Redis/API is temporarily unavailable.
      }
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.activeSimulatedExam);
      parsed = raw ? (JSON.parse(raw) as SimulatedExamSession | null) : null;

      if (parsed) {
        const endsAtMs = new Date(parsed.endsAt).getTime();
        const startedAtMs = new Date(parsed.startedAt).getTime();
        const hasValidDates = Number.isFinite(endsAtMs) && Number.isFinite(startedAtMs);
        const isPaused = Boolean(parsed.pausedAt) && (parsed.pausedRemainingSeconds ?? 0) > 0;
        const isExpired = !hasValidDates || (parsed.timerMode !== "COUNTUP_FREE" && parsed.timerMode !== "NONE" && !isPaused && endsAtMs <= Date.now());
        const isSubmitted = Boolean(parsed.submittedAt);

        if (isExpired || isSubmitted) {
          parsed = null;
          window.localStorage.removeItem(STORAGE_KEYS.activeSimulatedExam);
        } else {
          restoredFromStorage = true;
        }
      }
    } catch {
      parsed = null;
      window.localStorage.removeItem(STORAGE_KEYS.activeSimulatedExam);
    }

    set({ session: parsed, draft, hydrated: true, authenticated, restoredFromStorage, nowMs: Date.now() });
  },
  setDraft: (draft) => { const { session, authenticated } = get(); set({ draft }); if (session && authenticated) void saveActiveSimuladoSession({ session, draft }).catch(() => undefined); },
  setNowMs: (value) => set({ nowMs: value }),
  startSession: (certificationCode, minutes = 90, config = {}) => {
    const startedAt = new Date();
    const timerMode = config.timerMode ?? "COUNTDOWN_LOCK";
    const endsAt = new Date(startedAt.getTime() + (timerMode === "COUNTDOWN_LOCK" ? minutes * 60 * 1000 : 0));

    const nextSession: SimulatedExamSession = {
      id: `sim-${startedAt.getTime()}`,
      startedAt: startedAt.toISOString(),
      endsAt: endsAt.toISOString(),
      certificationCode,
      locked: true,
      timerMode,
      examStyle: config.examStyle ?? "EXAM",
    };

    const { authenticated } = get();
    persistSession(nextSession, authenticated, null);
    set({ session: nextSession, draft: null, restoredFromStorage: false, nowMs: Date.now() });
  },
  submitSession: () => {
    const { authenticated } = get();
    persistSession(null, authenticated, null);
    set({ session: null, draft: null, restoredFromStorage: false, nowMs: 0 });
  },
  clearSession: () => {
    const { authenticated } = get();
    persistSession(null, authenticated, null);
    set({ session: null, draft: null, restoredFromStorage: false, nowMs: 0 });
  },
  pauseSession: () => {
    const { session, authenticated, draft } = get();
    if (!session || session.pausedAt || session.submittedAt) return;
    if (session.timerMode === "NONE") {
      const next: SimulatedExamSession = { ...session, pausedAt: new Date().toISOString(), pausedRemainingSeconds: 0 };
      persistSession(next, authenticated, draft);
      set({ session: next });
      return;
    }
    if (session.timerMode === "COUNTUP_FREE") {
      const next: SimulatedExamSession = { ...session, pausedAt: new Date().toISOString(), pausedRemainingSeconds: Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)) };
      persistSession(next, authenticated, draft);
      set({ session: next });
      return;
    }
    const endsAtMs = new Date(session.endsAt).getTime();
    const pausedRemainingSeconds = Math.max(0, Math.floor((endsAtMs - Date.now()) / 1000));
    const next: SimulatedExamSession = { ...session, pausedAt: new Date().toISOString(), pausedRemainingSeconds };
    persistSession(next, authenticated, draft);
    set({ session: next });
  },
  resumeSession: () => {
    const { session, authenticated, draft } = get();
    if (!session || !session.pausedAt) return;
    const remaining = session.pausedRemainingSeconds ?? 0;
    if (session.timerMode === "COUNTUP_FREE") {
      const startedAt = new Date(Date.now() - remaining * 1000).toISOString();
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { pausedAt, pausedRemainingSeconds, ...rest } = session;
      const next: SimulatedExamSession = { ...rest, startedAt };
      persistSession(next, authenticated, draft);
      set({ session: next, nowMs: Date.now() });
      return;
    }
    if (session.timerMode === "NONE") {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { pausedAt, pausedRemainingSeconds, ...rest } = session;
      persistSession(rest, authenticated, draft);
      set({ session: rest, nowMs: Date.now() });
      return;
    }
    const newEndsAt = new Date(Date.now() + remaining * 1000).toISOString();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { pausedAt, pausedRemainingSeconds, ...rest } = session;
    const next: SimulatedExamSession = { ...rest, endsAt: newEndsAt };
    persistSession(next, authenticated, draft);
    set({ session: next, nowMs: Date.now() });
  },
  acknowledgeRestoredSession: () => {
    if (!get().restoredFromStorage) {
      return;
    }

    set({ restoredFromStorage: false });
  },
}));
