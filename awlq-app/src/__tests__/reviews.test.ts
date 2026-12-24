import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma, getSession, cacheDel, checkRateLimit, recordEvent } = vi.hoisted(() => ({
  mockPrisma: {
    user: { findUnique: vi.fn() },
    appReview: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
    },
  },
  getSession: vi.fn(),
  cacheDel: vi.fn(),
  checkRateLimit: vi.fn(),
  recordEvent: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ auth: { api: { getSession } } }));
vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit }));
vi.mock("@/lib/cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cache")>()),
  cacheDel,
}));
vi.mock("@/lib/redis", () => ({ redis: null }));
vi.mock("@/features/audit/server/audit-service", () => ({ recordEvent }));

import { DELETE, GET, PUT } from "@/app/api/reviews/me/route";
import { GET as adminGet } from "@/app/api/admin/reviews/route";
import { PATCH } from "@/app/api/admin/reviews/[id]/route";

const validReview = {
  rating: 5,
  text: "As questões ajudaram muito no meu estudo.",
  publicConsent: true,
};
const review = { id: "review-1", ...validReview, status: "pending" };
const updatedAt = "2026-12-15T10:00:00.000Z";
const routeContext = { params: Promise.resolve({ id: review.id }) };

function request(method: string, path = "/api/reviews/me", body?: unknown) {
  return new NextRequest(`http://localhost${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function moderate(action: string) {
  return PATCH(
    request("PATCH", "/api/admin/reviews/review-1", { action, updatedAt }),
    routeContext,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  getSession.mockResolvedValue({ user: { id: "user-1" } });
  mockPrisma.user.findUnique.mockResolvedValue({
    id: "user-1",
    role: "user",
    active: true,
    accessStatus: "approved",
  });
  mockPrisma.appReview.upsert.mockResolvedValue(review);
});

describe("/api/reviews/me", () => {
  it("requires an approved session to write", async () => {
    getSession.mockResolvedValueOnce(null);
    expect((await PUT(request("PUT", undefined, validReview))).status).toBe(401);
    for (const accessStatus of ["pending", "rejected"]) {
      mockPrisma.user.findUnique.mockResolvedValueOnce({ active: true, accessStatus });
      expect((await PUT(request("PUT", undefined, validReview))).status).toBe(403);
    }
    expect(mockPrisma.appReview.upsert).not.toHaveBeenCalled();
  });

  it.each([
    { rating: 0 },
    { rating: 6 },
    { rating: 2.5 },
    { rating: "5" },
    { text: "   muito curto   " },
    { text: "a".repeat(281) },
    { text: "<strong>Gostei muito das trilhas.</strong>" },
    { publicConsent: false },
    { publicConsent: "true" },
    { publicConsent: undefined },
  ])("rejects invalid review fields (%j)", async (fields) => {
    const response = await PUT(request("PUT", undefined, { ...validReview, ...fields }));
    expect(response.status).toBe(400);
    expect(mockPrisma.appReview.upsert).not.toHaveBeenCalled();
  });

  it("creates one review per user and sends edits back to moderation", async () => {
    const response = await PUT(
      request("PUT", undefined, { ...validReview, text: ` ${validReview.text} ` }),
    );
    expect(await response.json()).toEqual({ review });
    expect(mockPrisma.appReview.upsert).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      create: { ...validReview, userId: "user-1" },
      update: {
        ...validReview,
        status: "pending",
        featured: false,
        moderatedAt: null,
        moderatedById: null,
      },
      select: { id: true, rating: true, text: true, status: true, publicConsent: true },
    });
    expect(checkRateLimit).toHaveBeenCalledWith("user-1", "reviews:write", 5, 60);
    expect(cacheDel).toHaveBeenCalledWith("global:public-landing:v2");
  });

  it("respects the per-user rate limit", async () => {
    checkRateLimit.mockResolvedValueOnce(new Response(null, { status: 429 }));
    expect((await PUT(request("PUT", undefined, validReview))).status).toBe(429);
    expect(mockPrisma.appReview.upsert).not.toHaveBeenCalled();
  });

  it("retrieves only the current user's review or null", async () => {
    mockPrisma.appReview.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(review);
    expect(await (await GET(request("GET"))).json()).toEqual({ review: null });
    expect(await (await GET(request("GET"))).json()).toEqual({ review });
    expect(mockPrisma.appReview.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user-1" } }),
    );
  });

  it("deletes only the current user's review and invalidates public data", async () => {
    expect((await DELETE(request("DELETE"))).status).toBe(204);
    expect(mockPrisma.appReview.deleteMany).toHaveBeenCalledWith({ where: { userId: "user-1" } });
    expect(cacheDel).toHaveBeenCalledWith("global:public-landing:v2");
  });
});

describe("admin reviews", () => {
  const path = "/api/admin/reviews";

  it("denies anonymous requests and regular users", async () => {
    getSession.mockResolvedValueOnce(null);
    expect((await adminGet(request("GET", path))).status).toBe(401);
    expect((await adminGet(request("GET", path))).status).toBe(403);
    expect((await moderate("approve")).status).toBe(403);
    expect(mockPrisma.appReview.findMany).not.toHaveBeenCalled();
    expect(mockPrisma.appReview.updateMany).not.toHaveBeenCalled();
  });

  it("filters and paginates the admin list", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: "admin-1", active: true, role: "admin" });
    mockPrisma.appReview.findMany.mockResolvedValue([]);
    mockPrisma.appReview.count.mockResolvedValue(50);
    const response = await adminGet(request("GET", `${path}?status=approved&page=2`));
    expect(await response.json()).toEqual({ reviews: [], total: 50, pageSize: 20 });
    expect(mockPrisma.appReview.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: "approved" },
        skip: 20,
        take: 20,
      }),
    );
    expect(mockPrisma.appReview.count).toHaveBeenCalledWith({ where: { status: "approved" } });
  });

  it.each([
    ["approve", { publicConsent: true }, { status: "approved" }],
    ["reject", {}, { status: "rejected", featured: false }],
    ["feature", { publicConsent: true, status: "approved" }, { featured: true }],
    ["unfeature", { publicConsent: true, status: "approved" }, { featured: false }],
  ])("audits and invalidates the landing on %s", async (action, constraints, changes) => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: "admin-1", active: true, role: "admin" });
    mockPrisma.appReview.updateMany.mockResolvedValue({ count: 1 });

    expect((await moderate(action)).status).toBe(204);
    expect(mockPrisma.appReview.updateMany).toHaveBeenCalledWith({
      where: { id: review.id, updatedAt: new Date(updatedAt), ...constraints },
      data: { ...changes, moderatedById: "admin-1", moderatedAt: expect.any(Date) },
    });
    expect(recordEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        actorUserId: "admin-1",
        resourceId: review.id,
        argsRedacted: { action, updatedAt },
      }),
    );
    expect(cacheDel).toHaveBeenCalledWith("global:public-landing:v2");
  });

  it("refuses to moderate a stale review", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: "admin-1", active: true, role: "admin" });
    mockPrisma.appReview.updateMany.mockResolvedValue({ count: 0 });
    expect((await moderate("approve")).status).toBe(409);
    expect(cacheDel).not.toHaveBeenCalled();
  });
});
