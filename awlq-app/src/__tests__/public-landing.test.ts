import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma, mockRedis } = vi.hoisted(() => ({
  mockPrisma: {
    $transaction: vi.fn(),
    certificationPreset: { upsert: vi.fn(), findMany: vi.fn() },
    studyQuestion: { count: vi.fn() },
    simuladoPack: { count: vi.fn() },
    user: { count: vi.fn() },
    achievement: { findMany: vi.fn() },
    changelogRelease: { findMany: vi.fn() },
    appReview: { findMany: vi.fn(), aggregate: vi.fn() },
    libraryContent: { findMany: vi.fn() },
    flashcardTemplate: { findMany: vi.fn() },
  },
  mockRedis: { get: vi.fn(), setex: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/redis", () => ({ redis: mockRedis }));

import { GET, OPTIONS } from "@/app/api/public/landing/route";
import { APP_VERSION } from "@/lib/app-version";
import { LEVELS } from "@/lib/levels";
import { LANDING_FEATURES } from "@/lib/public-landing";

const publicCertification = {
  code: "CLF-C02",
  name: "AWS Certified Cloud Practitioner",
  examLevel: "FOUNDATIONAL",
  badgeImageUrl: null,
};

const publicAchievement = {
  code: "FIRST_QUEST",
  name: "Primeira missão",
  description: "Conclua sua primeira missão.",
  rarity: "common",
  imageUrl: null,
};

const publicLibraryItem = {
  id: "library-1",
  type: "PDF",
  title: "Guia AWS",
  description: "Material público.",
  category: "SAA",
  authorName: "Equipe AWS Quest",
  accessCount: 12,
};

const publicRelease = {
  version: "v1.2.3",
  releasedAt: "2026-12-10T14:30:00.000Z",
  entries: [{ category: "feature", text: "Novas trilhas de estudo." }],
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("LANDING_ORIGIN", "");
  mockRedis.get.mockResolvedValue(null);
  mockPrisma.$transaction.mockImplementation((queries: Promise<unknown>[]) => Promise.all(queries));
  mockPrisma.appReview.findMany.mockResolvedValue([]);
  mockPrisma.appReview.aggregate.mockResolvedValue({ _count: 0, _avg: { rating: null } });
  mockPrisma.libraryContent.findMany.mockResolvedValue([publicLibraryItem]);
  mockPrisma.flashcardTemplate.findMany.mockResolvedValue([
    {
      id: "fc1",
      front: "O que é S3?",
      back: "Armazenamento de objetos.",
      awsService: { name: "Amazon S3" },
    },
  ]);
  mockPrisma.certificationPreset.findMany.mockResolvedValue([
    { ...publicCertification, id: "internal-cert-id", examGuide: "internal guide" },
  ]);
  mockPrisma.studyQuestion.count.mockResolvedValue(120);
  mockPrisma.simuladoPack.count.mockResolvedValue(3);
  mockPrisma.user.count.mockResolvedValue(42);
  mockPrisma.achievement.findMany.mockResolvedValue([publicAchievement]);
  mockPrisma.changelogRelease.findMany.mockResolvedValue([
    {
      tagName: publicRelease.version,
      releasedAt: new Date(publicRelease.releasedAt),
      entries: publicRelease.entries,
    },
  ]);
});

afterEach(() => vi.unstubAllEnvs());

describe("GET /api/public/landing", () => {
  it("returns only public data and caches the landing data for five minutes", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
    const payload = await response.json();
    const lastLevel = LEVELS[LEVELS.length - 1];
    expect(payload).toEqual({
      version: APP_VERSION,
      certifications: [publicCertification],
      features: LANDING_FEATURES,
      stats: { questions: 120, simulados: 3, users: 42, certifications: 1 },
      levels: [
        ...LEVELS.slice(0, -1).map(({ number, name, min, max, tone }) => ({
          number,
          name,
          min,
          max,
          tone,
        })),
        {
          number: lastLevel.number,
          name: lastLevel.name,
          min: lastLevel.min,
          max: null,
          tone: lastLevel.tone,
        },
      ],
      achievements: [publicAchievement],
      library: [publicLibraryItem],
      flashcards: [
        {
          id: "fc1",
          front: "O que é S3?",
          back: "Armazenamento de objetos.",
          service: "Amazon S3",
        },
      ],
      changelog: [publicRelease],
      reviews: [],
      reviewsSummary: { count: 0, average: null },
    });

    expect(mockPrisma.certificationPreset.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { active: true } }),
    );
    expect(mockPrisma.studyQuestion.count).toHaveBeenCalledWith({ where: { active: true } });
    expect(mockPrisma.simuladoPack.count).toHaveBeenCalledWith({ where: { active: true } });
    expect(mockPrisma.user.count).toHaveBeenCalledWith({
      where: { accessStatus: "approved", active: true },
    });
    expect(mockPrisma.achievement.findMany).toHaveBeenCalledWith({
      where: { active: true },
      orderBy: [{ displayOrder: "asc" }, { code: "asc" }],
      select: { code: true, name: true, description: true, rarity: true, imageUrl: true },
    });
    expect(mockPrisma.libraryContent.findMany).toHaveBeenCalledWith({
      where: { published: true },
      orderBy: [{ accessCount: "desc" }, { createdAt: "desc" }],
      take: 8,
      select: {
        id: true,
        type: true,
        title: true,
        description: true,
        category: true,
        authorName: true,
        accessCount: true,
      },
    });
    expect(mockPrisma.changelogRelease.findMany).toHaveBeenCalledWith({
      where: { published: true, releasedAt: { not: null } },
      orderBy: [{ releasedAt: "desc" }, { githubId: "desc" }],
      take: 3,
      select: {
        tagName: true,
        releasedAt: true,
        entries: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          take: 5,
          select: { category: true, text: true },
        },
      },
    });
    expect(mockRedis.get).toHaveBeenCalledWith("global:public-landing:v2");
    expect(mockRedis.setex).toHaveBeenCalledWith(
      "global:public-landing:v2",
      300,
      expect.any(String),
    );

    mockRedis.get.mockImplementation(
      async (key: string) =>
        mockRedis.setex.mock.calls.find(([storedKey]) => storedKey === key)?.[2] ?? null,
    );
    expect(await (await GET()).json()).toEqual(payload);
    expect(mockPrisma.achievement.findMany).toHaveBeenCalledTimes(1);
    expect(mockPrisma.changelogRelease.findMany).toHaveBeenCalledTimes(1);
  });

  it("lists approved and consented reviews in featured order and aggregates beyond the list limit", async () => {
    const base = { rating: 5, text: "O app ajudou nos meus estudos.", locale: "pt-BR" };
    const records = [
      {
        id: "featured",
        featured: true,
        createdAt: new Date("2026-12-12"),
        user: { username: "pixel_builder", email: "private@example.com", name: "Nome Privado" },
      },
      {
        id: "recent",
        featured: false,
        createdAt: new Date("2026-12-14"),
        user: { username: "cloud_runner" },
      },
      {
        id: "invalid-username",
        featured: false,
        createdAt: new Date("2026-12-13"),
        user: { username: "invalid@example.com" },
      },
    ];
    mockPrisma.appReview.findMany.mockResolvedValue(
      records.map((row) => ({ ...base, ...row, userId: "private-id" })),
    );
    mockPrisma.appReview.aggregate.mockResolvedValue({ _count: 25, _avg: { rating: 4.56 } });

    const payload = await (await GET()).json();
    expect(payload.reviews).toEqual(
      records.slice(0, 2).map(({ id, featured, createdAt, user }) => ({
        ...base,
        id,
        featured,
        createdAt: createdAt.toISOString(),
        name: user.username,
        avatarUrl: null,
      })),
    );
    expect(payload.reviewsSummary).toEqual({ count: 25, average: 4.6 });
    expect(mockPrisma.appReview.findMany).toHaveBeenCalledWith({
      where: { status: "approved", publicConsent: true, user: { username: { not: null } } },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      take: 12,
      select: {
        id: true,
        rating: true,
        text: true,
        locale: true,
        featured: true,
        createdAt: true,
        user: { select: { username: true, profile: { select: { avatarUrl: true } }, image: true } },
      },
    });
    expect(mockPrisma.appReview.aggregate).toHaveBeenCalledWith({
      where: { status: "approved", publicConsent: true },
      _count: true,
      _avg: { rating: true },
    });
  });

  it("refreshes an older v2 cache entry without review fields", async () => {
    mockRedis.get.mockResolvedValueOnce(JSON.stringify({ stats: {} }));
    const payload = await (await GET()).json();
    expect(payload.reviewsSummary).toEqual({ count: 0, average: null });
    expect(mockRedis.setex).toHaveBeenCalledWith(
      "global:public-landing:v2",
      300,
      expect.any(String),
    );
  });

  it("includes all feature keys with nonempty titles and usable relative links", () => {
    expect(LANDING_FEATURES.map(({ key }) => key).sort()).toEqual([
      "achievements",
      "arena",
      "biblioteca",
      "changelog",
      "desafio-semanal",
      "flashcards",
      "jornada",
      "kc",
      "lab",
      "leaderboard",
      "mentor",
      "noticias",
      "players",
      "quiz-diario",
      "revisao",
      "simulado",
      "sprint",
      "trilhas",
    ]);
    for (const { title, href } of LANDING_FEATURES) {
      expect(title.trim()).not.toBe("");
      expect(href).toMatch(/^\/[a-z]/);
    }
  });

  it("allows the configured local origin on GET and preflight without credentials", async () => {
    const origin = "http://localhost:5173";
    vi.stubEnv("LANDING_ORIGIN", origin);

    const preflight = OPTIONS();
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("Access-Control-Allow-Methods")).toContain("GET");
    expect(preflight.headers.get("Access-Control-Allow-Headers")).toBe("Content-Type");

    for (const response of [preflight, await GET()]) {
      expect(response.headers.get("Access-Control-Allow-Origin")).toBe(origin);
      expect(response.headers.get("Access-Control-Allow-Credentials")).toBeNull();
    }
  });

  it("omits CORS for preflight when there is no explicit origin", () => {
    expect(OPTIONS().headers.get("Access-Control-Allow-Origin")).toBeNull();

    vi.stubEnv("LANDING_ORIGIN", "*");
    expect(OPTIONS().headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});
