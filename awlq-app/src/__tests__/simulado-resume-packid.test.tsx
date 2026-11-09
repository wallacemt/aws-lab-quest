// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SimuladoScreen } from "@/features/study/screens/SimuladoScreen";
import { STORAGE_KEYS, safeLocalStorageGet, safeLocalStorageSet } from "@/lib/storage";
import type { SimuladoDraft, StudyQuestion } from "@/lib/types";

const draftQuestion: StudyQuestion = {
  id: "q1",
  statement: "Pergunta de teste",
  certificationCode: "SAA-C03",
  topic: "S3",
  difficulty: "easy",
  questionType: "single",
  options: { A: "A", B: "B", C: "C", D: "D", E: "" },
  correctOption: "A",
  correctOptions: ["A"],
  explanations: { A: "", B: "", C: "", D: "", E: "" },
  optionMapping: {
    displayToOriginal: { A: "A", B: "B", C: "C", D: "D", E: "E" },
    originalToDisplay: { A: "A", B: "B", C: "C", D: "D", E: "E" },
  },
};

const session = {
  id: "sess-1",
  certificationCode: "SAA-C03",
  timerMode: "NONE" as const,
  startedAt: new Date().toISOString(),
  endsAt: new Date().toISOString(),
};

const routerMock = { push: vi.fn(), replace: vi.fn() };
const searchParamsMock = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  useSearchParams: () => searchParamsMock,
}));
const simulatedExamMock = {
  hydrated: true,
  isActive: true,
  isPaused: false,
  remainingSeconds: 0,
  session,
  startSession: vi.fn(),
  submitSession: vi.fn(),
  clearSession: vi.fn(),
  pauseSession: vi.fn(),
  resumeSession: vi.fn(),
};
const userProfileMock = { profile: { role: "user", totalXp: 0, name: "Ana" }, refreshTotalXp: vi.fn() };
const noop = () => {};

vi.mock("@/hooks/useSimulatedExam", () => ({ useSimulatedExam: () => simulatedExamMock }));
vi.mock("@/hooks/useUserProfile", () => ({ useUserProfile: () => userProfileMock }));
vi.mock("@/hooks/useRequireAuth", () => ({ useRequireAuth: () => ({ requireAuth: () => true }) }));
vi.mock("@/features/study/components/notifications/useProgressNotifications", () => ({
  useProgressNotifications: () => noop,
}));
vi.mock("@/features/study/services", () => ({
  createSimuladoQuestionsFromPack: vi.fn(),
  createStudyExplanation: vi.fn(),
  fetchSimuladoExamGuide: vi.fn().mockResolvedValue({ examGuide: null }),
  fetchWeakServices: vi.fn().mockResolvedValue([]),
  isAnswerCorrect: vi.fn(),
  normalizeAnswerValue: vi.fn().mockReturnValue([]),
  normalizeCorrectOptions: vi.fn().mockReturnValue([]),
  reportStudyQuestion: vi.fn(),
  saveStudyHistory: vi.fn(),
  saveStudyHistoryExplanation: vi.fn(),
}));

vi.stubGlobal(
  "fetch",
  vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ packs: [], certificationCode: null, certificationName: null, passingScorePercent: null }),
  }),
);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

describe("simulado draft resume preserves pack association", () => {
  it("restores packId/packName from the draft when resuming", () => {
    const draft: SimuladoDraft = {
      sessionId: session.id,
      packId: "pack-123",
      packName: "[TESTE] Pack",
      questions: [draftQuestion],
      answers: {},
      currentIndex: 0,
      markedForReview: [],
    };
    safeLocalStorageSet(STORAGE_KEYS.simuladoDraft, draft);

    render(<SimuladoScreen />);

    fireEvent.click(screen.getByText("Retomar de onde parei"));

    const saved = safeLocalStorageGet<SimuladoDraft | null>(STORAGE_KEYS.simuladoDraft, null);
    expect(saved?.packId).toBe("pack-123");
    expect(saved?.packName).toBe("[TESTE] Pack");
  });
});
