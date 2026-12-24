import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    $transaction: vi.fn(),
    appReview: { findMany: vi.fn(), count: vi.fn(), groupBy: vi.fn() },
  },
}));
vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

import { GET } from "@/app/api/public/reviews/route";

beforeEach(() => {
  vi.resetAllMocks();
  mockPrisma.$transaction.mockImplementation((queries: Promise<unknown>[]) => Promise.all(queries));
  mockPrisma.appReview.findMany.mockResolvedValue([
    {
      id: "r1",
      rating: 5,
      text: "Ótimo",
      locale: "pt-BR",
      featured: false,
      createdAt: new Date("2026-12-01"),
      user: { username: "cloud_runner", profile: null, image: null },
    },
    {
      id: "r2",
      rating: 5,
      text: "Oculto",
      locale: "pt-BR",
      featured: false,
      createdAt: new Date("2026-12-01"),
      user: { username: "bad@name", profile: null, image: null },
    },
  ]);
  mockPrisma.appReview.count.mockResolvedValue(25);
  mockPrisma.appReview.groupBy.mockResolvedValue([
    { rating: 5, _count: { _all: 20 } },
    { rating: 3, _count: { _all: 5 } },
  ]);
});

describe("GET /api/public/reviews", () => {
  it("pagina, filtra por nota e devolve só campos públicos", async () => {
    const body = await (
      await GET(new Request("http://x/api/public/reviews?page=2&rating=5"))
    ).json();
    expect(mockPrisma.appReview.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "approved",
          publicConsent: true,
          user: { username: { not: null } },
          rating: 5,
        },
        skip: 12,
        take: 12,
      }),
    );
    expect(body.reviews).toEqual([
      {
        id: "r1",
        rating: 5,
        text: "Ótimo",
        name: "cloud_runner",
        avatarUrl: null,
        locale: "pt-BR",
        featured: false,
        createdAt: "2026-12-01T00:00:00.000Z",
      },
    ]);
    expect(body).toMatchObject({ page: 2, pageSize: 12, total: 25, pages: 3 });
    expect(body.distribution).toEqual([
      { rating: 5, count: 20 },
      { rating: 4, count: 0 },
      { rating: 3, count: 5 },
      { rating: 2, count: 0 },
      { rating: 1, count: 0 },
    ]);
  });

  it("ignora parâmetros inválidos", async () => {
    await GET(new Request("http://x/api/public/reviews?page=-3&rating=9"));
    expect(mockPrisma.appReview.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: "approved", publicConsent: true, user: { username: { not: null } } },
        skip: 0,
      }),
    );
  });
});
