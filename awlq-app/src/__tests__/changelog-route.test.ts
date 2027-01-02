import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireApprovedUser: vi.fn(),
  findUnique: vi.fn(),
  findFirst: vi.fn(),
  findMany: vi.fn(),
  upsert: vi.fn(),
}));
vi.mock("@/lib/user-auth", () => ({ requireApprovedUser: mocks.requireApprovedUser }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    userProfile: { findUnique: mocks.findUnique, upsert: mocks.upsert },
    changelogRelease: { findFirst: mocks.findFirst, findMany: mocks.findMany },
  },
}));
import { GET } from "@/app/api/changelog/route";

describe("GET /api/changelog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireApprovedUser.mockResolvedValue({ user: { id: "u1" } });
    mocks.findUnique.mockResolvedValue({ changelogSeenAt: null });
    mocks.findFirst.mockResolvedValue({ createdAt: new Date() });
    mocks.findMany.mockResolvedValue([{ id: "r1" }]);
  });
  it("returns published releases and the user's unread state", async () => {
    const response = await GET(new Request("http://localhost/api/changelog") as never);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      releases: [{ id: "r1" }],
      hasUnread: true,
    });
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { published: true } }),
    );
  });
  it("requires an approved user", async () => {
    mocks.requireApprovedUser.mockResolvedValue({
      response: Response.json({ error: "unauthorized" }, { status: 401 }),
    });
    const response = await GET(new Request("http://localhost/api/changelog") as never);
    expect(response.status).toBe(401);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });
});
