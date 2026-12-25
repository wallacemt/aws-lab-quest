// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { profile } = vi.hoisted(() => ({
  profile: {
    name: "Ana",
    username: "ana",
    totalXp: 200 as number | undefined,
    certificationPresetCode: "",
  },
}));
vi.mock("@/hooks/useUserProfile", () => ({ useUserProfile: () => ({ profile, hydrated: true }) }));
vi.mock("@/hooks/useRealtimeLeaderboard", () => ({ useRealtimeChannel: vi.fn() }));

import { HomeScreen } from "@/features/utils/screens/HomeScreen";
import { fetchToday } from "@/features/utils/services/home-api";

type Reply = { status?: number; body?: unknown } | Promise<Response>;
let replies: Record<string, () => Reply>;

beforeEach(() => {
  Object.assign(profile, { username: "ana", totalXp: 200 });
  replies = {
    "/api/daily-quiz": () => ({ body: { quiz: null, completed: false } }),
    "/api/retention/flashcards": () => ({ body: { dueTotal: 2 } }),
    "/api/study/streak": () => ({ body: { streakDays: 3, studiedToday: true } }),
    "/api/weekly-challenge": () => ({ body: { challenge: null } }),
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const reply = replies[url]?.() ?? { body: {} };
      return reply instanceof Promise
        ? reply
        : Response.json(reply.body ?? {}, { status: reply.status ?? 200 });
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("fetchToday", () => {
  it("dia sem quiz publicado não conta como quiz disponível", async () => {
    expect(await fetchToday(null)).toEqual({
      quiz: "hidden",
      flashcardsDue: 2,
      streak: { streakDays: 3, studiedToday: true },
      weeklyChallenge: false,
      failed: false,
    });
  });

  it("quiz publicado e não respondido fica disponível", async () => {
    replies["/api/daily-quiz"] = () => ({ body: { quiz: { id: "q" }, completed: false } });
    expect((await fetchToday(null)).quiz).toBe("available");
  });

  it("em falha avisa e mantém o valor anterior", async () => {
    const previous = await fetchToday(null);
    replies["/api/retention/flashcards"] = () => ({ status: 500 });
    expect(await fetchToday(previous)).toMatchObject({ flashcardsDue: 2, failed: true });
  });

  it("visitante sem acesso não vê aviso de falha", async () => {
    for (const url of Object.keys(replies)) replies[url] = () => ({ status: 401 });
    expect(await fetchToday(null)).toMatchObject({ quiz: "hidden", streak: null, failed: false });
  });

  it("limita a espera de cada consulta", async () => {
    await fetchToday(null);
    for (const [, init] of vi.mocked(fetch).mock.calls) {
      expect(init?.signal).toBeInstanceOf(AbortSignal);
    }
  });
});

describe("HomeScreen", () => {
  it("só mostra o desafio semanal quando há um aberto", async () => {
    const { unmount } = render(<HomeScreen />);
    await screen.findByText("2 cards para revisar hoje.");
    expect(document.querySelector('a[href="/desafio-semanal"]')).toBeNull();
    unmount();

    replies["/api/weekly-challenge"] = () => ({ body: { challenge: { id: "c" } } });
    render(<HomeScreen />);
    await waitFor(() =>
      expect(document.querySelectorAll('a[href="/desafio-semanal"]')).toHaveLength(2),
    );
  });

  it("omite nível e XP quando o perfil não carregou", async () => {
    Object.assign(profile, { username: "", totalXp: 0 });
    render(<HomeScreen />);
    await screen.findByText("2 cards para revisar hoje.");
    expect(screen.queryByText(/Nível 1/)).toBeNull();
  });

  it("mostra o aviso com opção de tentar de novo", async () => {
    replies["/api/study/streak"] = () => ({ status: 500 });
    render(<HomeScreen />);
    const retry = await screen.findByRole("button", { name: "Tentar de novo" });
    replies["/api/study/streak"] = () => ({ body: { streakDays: 7, studiedToday: true } });
    act(() => retry.click());
    await screen.findByText("7 dias de sequência");
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).toBeNull();
  });

  it("ignora a resposta atrasada de uma consulta antiga", async () => {
    let finishOld: (response: Response) => void = () => undefined;
    replies["/api/study/streak"] = () => new Promise<Response>((resolve) => (finishOld = resolve));
    render(<HomeScreen />);
    await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/study/streak", expect.anything()));

    replies["/api/study/streak"] = () => ({ body: { streakDays: 9, studiedToday: true } });
    act(() => void window.dispatchEvent(new Event("focus")));
    await screen.findByText("9 dias de sequência");

    await act(async () => {
      finishOld(Response.json({ streakDays: 1, studiedToday: true }));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.getByText("9 dias de sequência")).toBeTruthy();
  });
});
