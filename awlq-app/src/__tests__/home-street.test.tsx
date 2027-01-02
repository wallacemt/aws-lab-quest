// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { userBehaviorProfile: { findUnique } } }));

import { StreetScene } from "@/features/utils/components/home/StreetScene";
import { ALL_APP_MODES } from "@/features/utils/home-apps";
import { PLACE_NAMES, pickNextSteps } from "@/features/utils/home-places";
import { getCurrentStreak } from "@/lib/streak";
import { readableTextOn } from "@/lib/themes";

const enabled = ALL_APP_MODES.map(({ id }) => id);
type State = Parameters<typeof pickNextSteps>[0];
const base: State = {
  quizAvailable: false,
  flashcardsDue: 0,
  streak: null,
  enabled,
  highlighted: [],
};
const ids = (state: Partial<State>) => pickNextSteps({ ...base, ...state }).map(({ id }) => id);

afterEach(cleanup);

describe("próximos passos da home", () => {
  it("prioriza quiz, cards vencidos e sequência, no máximo três", () => {
    expect(
      ids({
        quizAvailable: true,
        flashcardsDue: 4,
        streak: { streakDays: 2, studiedToday: false },
        highlighted: ["arena"],
      }),
    ).toEqual(["quiz-diario", "flashcards", "sprint"]);
  });

  it("não sugere ferramenta desligada pelo admin nem repete itens", () => {
    expect(ids({ flashcardsDue: 4, enabled: ["simulado"], highlighted: ["simulado"] })).toEqual([
      "simulado",
    ]);
  });

  it("não cobra sequência de quem já estudou hoje", () => {
    expect(ids({ streak: { streakDays: 3, studiedToday: true } })).toEqual(["simulado"]);
  });

  it("em pausa só recomenda o Quiz Diário mesmo com cards e destaques", () => {
    expect(
      ids({
        studyPaused: true,
        quizAvailable: true,
        flashcardsDue: 12,
        streak: { streakDays: 4, studiedToday: false },
        highlighted: ["simulado"],
      }),
    ).toEqual(["quiz-diario"]);
  });

  it("em pausa não adiciona cobranças quando o quiz já foi concluído", () => {
    expect(ids({ studyPaused: true, flashcardsDue: 12, highlighted: ["simulado"] })).toEqual([]);
  });
});

describe("rua principal", () => {
  it("mostra só os prédios ligados e o Nimbo reage ao foco", () => {
    render(<StreetScene enabled={["arena", "mentor"]} greeting="Por onde começamos?" />);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/arena", "/mentor"]);

    fireEvent.focus(links[1]);
    expect(screen.getByText("A coruja sabe por onde ir.")).toBeTruthy();
    fireEvent.blur(links[1]);
    expect(screen.getByText("Por onde começamos?")).toBeTruthy();
  });

  it("os pombos voam quando o Nimbo cruza a praça e depois voltam", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<StreetScene enabled={["arena"]} greeting="Oi" />);
      const state = () => container.querySelector(".home-dove")?.getAttribute("data-state");
      expect(state()).toBe("ground");
      fireEvent.focus(screen.getByRole("link"));
      expect(state()).toBe("away");
      act(() => vi.advanceTimersByTime(6000));
      expect(state()).toBe("back");
      act(() => vi.advanceTimersByTime(1500));
      expect(state()).toBe("ground");
    } finally {
      vi.useRealTimers();
    }
  });

  it("toda ferramenta tem um lugar na cidade", () => {
    expect(enabled.filter((id) => !PLACE_NAMES[id])).toEqual([]);
  });
});

describe("getCurrentStreak", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-24T12:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["2026-12-24T01:00:00Z", { streakDays: 5, studiedToday: true }],
    ["2026-12-23T23:00:00Z", { streakDays: 5, studiedToday: false }],
    ["2026-12-21T10:00:00Z", { streakDays: 0, studiedToday: false }],
  ])("último estudo em %s", async (date, expected) => {
    findUnique.mockResolvedValue({ streakDays: 5, lastStreakDate: new Date(date) });
    expect(await getCurrentStreak("u1")).toEqual(expected);
  });

  it("sem perfil de estudo devolve zero", async () => {
    findUnique.mockResolvedValue(null);
    expect(await getCurrentStreak("u1")).toEqual({ streakDays: 0, studiedToday: false });
  });
});

describe("readableTextOn", () => {
  it("considera a superfície sob uma cor translúcida", () => {
    expect(readableTextOn("#00000022", "#fffaf0")).toBe("#1d1233");
    expect(readableTextOn("#00000022", "#241446")).toBe("#ffffff");
  });

  it.each([
    ["#123", "#ffffff"],
    ["#123f", "#ffffff"],
    ["#1234", "#1d1233"],
    ["#112233ff", "#ffffff"],
    ["#fff", "#1d1233"],
    ["#12345", "#1d1233"],
  ])("%s usa %s", (background, text) => {
    expect(readableTextOn(background)).toBe(text);
  });
});
