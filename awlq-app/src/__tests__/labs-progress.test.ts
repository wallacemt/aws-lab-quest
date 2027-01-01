import { beforeEach, describe, expect, it, vi } from "vitest";

const { prisma, applyLabRewards } = vi.hoisted(() => {
  const prisma = {
    lab: { findFirst: vi.fn() },
    labProgress: { findUnique: vi.fn(), upsert: vi.fn(), updateMany: vi.fn() },
    questHistory: { create: vi.fn() },
    userProfile: { findUnique: vi.fn() },
    $transaction: vi.fn(),
  };
  return { prisma, applyLabRewards: vi.fn() };
});
vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@/lib/lab-rewards", () => ({ applyLabRewards }));
vi.mock("@/lib/certification-journey", () => ({
  getOrCreateActiveJourney: vi.fn().mockResolvedValue({ id: "journey" }),
}));
vi.mock("@/lib/xp-weights", async (original) => ({
  ...(await original<typeof import("@/lib/xp-weights")>()),
  listXpWeightsByActivity: vi.fn().mockResolvedValue([]),
}));

import { completeLab, isLabLocked, saveLabProgress } from "@/features/labs/server/lab-service";
import { REQUIRED_LAB_SLUG } from "@/features/labs/lib/labs";

const user = { id: "u1", name: "Ana" };
const lab = {
  id: "lab1",
  title: "Lab",
  difficulty: "easy",
  services: ["S3"],
  body: "## Etapa: Criar\n\n### Console\n\nx\n\n## Limpeza\n\n### Console\n\ny",
};

beforeEach(() => {
  vi.clearAllMocks();
  // Sem o lab obrigatório publicado, nada bloqueia.
  prisma.lab.findFirst.mockImplementation(async ({ where }) =>
    where.slug === REQUIRED_LAB_SLUG ? null : lab,
  );
  prisma.labProgress.updateMany.mockResolvedValue({ count: 1 });
  prisma.questHistory.create.mockResolvedValue({ id: "h1", xp: 160 });
  prisma.$transaction.mockImplementation((run) => run(prisma));
  applyLabRewards.mockResolvedValue({ prevXp: 0, newXp: 160, newAchievements: [] });
});

function progress(completedSteps: string[], completedAt: Date | null = null) {
  prisma.labProgress.findUnique.mockResolvedValue({ id: "p1", completedSteps, completedAt });
}

describe("progresso do lab", () => {
  it("guarda só etapas que existem", async () => {
    expect(await saveLabProgress("u1", "lab", ["criar", "inventada"])).toEqual(["criar"]);
  });

  it("não salva em lab que não está publicado", async () => {
    prisma.lab.findFirst.mockResolvedValue(null);
    expect(await saveLabProgress("u1", "lab", ["criar"])).toBeNull();
    expect(prisma.labProgress.upsert).not.toHaveBeenCalled();
  });
});

describe("conclusão do lab", () => {
  it("dá o XP de todas as etapas, calculado no servidor", async () => {
    progress(["criar", "limpeza"]);
    expect(await completeLab(user, "lab")).toMatchObject({ status: "completed", xp: 160 });
    expect(prisma.questHistory.create.mock.calls[0][0].data).toMatchObject({
      userId: "u1",
      xp: 160,
      tasksCount: 2,
      journeyId: "journey",
    });
  });

  it("exige a limpeza", async () => {
    progress(["criar"]);
    expect(await completeLab(user, "lab")).toEqual({ status: "incomplete" });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("não dá XP de novo para lab já concluído", async () => {
    progress(["criar", "limpeza"], new Date());
    expect(await completeLab(user, "lab")).toEqual({ status: "already-completed" });
    expect(prisma.questHistory.create).not.toHaveBeenCalled();
  });

  it("não dá XP em dobro quando dois pedidos chegam juntos", async () => {
    progress(["criar", "limpeza"]);
    prisma.labProgress.updateMany.mockResolvedValue({ count: 0 });
    expect(await completeLab(user, "lab")).toEqual({ status: "already-completed" });
    expect(prisma.questHistory.create).not.toHaveBeenCalled();
    expect(applyLabRewards).not.toHaveBeenCalled();
  });
});

describe("lab obrigatório", () => {
  beforeEach(() => prisma.lab.findFirst.mockResolvedValue(lab));

  it("bloqueia os outros até ser concluído", async () => {
    progress(["criar"]);
    expect(await isLabLocked("lab", "u1")).toBe(true);
    expect(await saveLabProgress("u1", "lab", ["criar"])).toBe("locked");
    expect(await completeLab(user, "outro")).toEqual({ status: "locked" });
    expect(prisma.labProgress.upsert).not.toHaveBeenCalled();
  });

  it("bloqueia visitante e nunca bloqueia o próprio obrigatório", async () => {
    expect(await isLabLocked("lab")).toBe(true);
    expect(await isLabLocked(REQUIRED_LAB_SLUG)).toBe(false);
  });

  it("libera depois da conclusão", async () => {
    progress(["criar", "limpeza"], new Date());
    expect(await isLabLocked("lab", "u1")).toBe(false);
  });
});
