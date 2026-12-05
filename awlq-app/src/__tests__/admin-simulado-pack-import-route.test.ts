import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockRequireAdmin, mockCreate } = vi.hoisted(() => ({ mockRequireAdmin: vi.fn(), mockCreate: vi.fn() }));
vi.mock("@/lib/admin-auth", () => ({ requireAdmin: mockRequireAdmin }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/simulado-pack-create", () => ({
  createSimuladoPack: mockCreate,
  isJourneyNarrative: (v: Record<string, unknown> | null) => !!v && ["stageName", "storyText", "awsContext"].every((k) => typeof v[k] === "string"),
}));

import { POST } from "@/app/api/admin/simulado-packs/import/route";

const narrative = { stageName: "Etapa", storyText: "História", awsContext: "Bedrock" };
const call = (body: unknown) =>
  POST(new NextRequest("http://localhost/api/admin/simulado-packs/import", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/admin/simulado-packs/import", () => {
  beforeEach(() => { vi.clearAllMocks(); mockCreate.mockResolvedValue(new Response("{}", { status: 201 })); });

  it("rejects payload without journeyNarrative", async () => {
    const res = await call({ name: "P", certificationCode: "AIF-C01", difficultyScore: 6, questions: [{}] });
    expect(res.status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("rejects payload without difficultyScore", async () => {
    expect((await call({ name: "P", certificationCode: "AIF-C01", journeyNarrative: narrative, questions: [{}] })).status).toBe(400);
  });

  it("forwards a full payload to the create logic with empty questionIds", async () => {
    const res = await call({ name: "P", certificationCode: "AIF-C01", difficultyScore: 6, journeyNarrative: narrative, questions: [{ statement: "x" }] });
    expect(res.status).toBe(201);
    const forwarded = await (mockCreate.mock.calls[0][0] as NextRequest).json();
    expect(forwarded).toMatchObject({ journeyNarrative: narrative, questionIds: [], difficultyScore: 6 });
  });
});
