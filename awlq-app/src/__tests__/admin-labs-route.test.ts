import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

const { requireAdmin, prisma, callAIWithTokenLimit } = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  prisma: {
    lab: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
  callAIWithTokenLimit: vi.fn(),
}));
vi.mock("@/lib/admin-auth", () => ({ requireAdmin }));
vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("@/lib/ai", () => ({
  callAIWithTokenLimit,
  extractJsonObject: (text: string) => {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    return start < 0 || end < start ? null : text.slice(start, end + 1);
  },
}));

import { POST as createLab, validateLab } from "@/app/api/admin/labs/route";
import { DELETE as deleteLab, PATCH as updateStatus } from "@/app/api/admin/labs/[labId]/route";
import { POST as generateLab } from "@/app/api/admin/labs/generate/route";

const admin = { ok: true as const, userId: "admin-1", email: "admin@test", role: "admin" };
const denied = {
  ok: false as const,
  response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
};
const diagram = {
  groups: [{ id: "aws", label: "AWS Cloud", kind: "cloud" }],
  nodes: [
    { id: "user", label: "User", service: "Client", icon: "user", col: 0, row: 0 },
    { id: "s3", label: "S3", service: "S3", icon: "s3", col: 1, row: 0, group: "aws" },
  ],
  edges: [{ from: "user", to: "s3", label: "Upload to the bucket." }],
};
const body =
  "## Objetivo\n\nObjetivo válido.\n\n## Pré-requisitos\n\nConta AWS.\n\n## Etapa: Criar recurso\n\nTexto.\n\n### Console\n\nPassos.\n\n### CLI\n\n```bash\naws sts get-caller-identity\n```\n\n### Conferir\n\nConfira.\n\n## Etapa: Validar recurso\n\nTexto.\n\n### Console\n\nPassos.\n\n### CLI\n\n```bash\naws s3 ls\n```\n\n### Conferir\n\nConfira.\n\n## Limpeza\n\n### Console\n\nRemova.\n\n### CLI\n\n```bash\naws s3 rb s3://bucket\n```\n\n## Fontes\n\n- https://docs.aws.amazon.com/";
const valid = {
  slug: "lab-teste",
  title: "Lab teste",
  summary: "Resumo",
  difficulty: "easy",
  estimatedMinutes: 30,
  estimatedCost: "Baixo",
  certifications: ["SAA"],
  services: ["S3"],
  diagram,
  body,
};
const request = (method: string, payload?: unknown) =>
  new NextRequest("http://localhost/api/admin/labs", {
    method,
    ...(payload
      ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
      : {}),
  });

beforeEach(() => vi.clearAllMocks());

describe("admin labs", () => {
  it("blocks create for a non-admin", async () => {
    requireAdmin.mockResolvedValue(denied);
    const response = await createLab(request("POST", valid));
    expect(response.status).toBe(403);
    expect(prisma.lab.create).not.toHaveBeenCalled();
  });

  it("rejects invalid diagram data", () => {
    expect(
      validateLab({ ...valid, diagram: {} }).some((problem) =>
        problem.startsWith("Diagrama inválido:"),
      ),
    ).toBe(true);
  });

  it("archives instead of deleting labs with progress", async () => {
    requireAdmin.mockResolvedValue(admin);
    prisma.lab.findUnique.mockResolvedValue({
      id: "lab-1",
      slug: "lab-teste",
      _count: { progress: 2 },
    });
    prisma.lab.update.mockResolvedValue({ id: "lab-1", status: "archived" });
    const response = await deleteLab(request("DELETE"), {
      params: Promise.resolve({ labId: "lab-1" }),
    });
    expect(response.status).toBe(200);
    expect((await response.json()).archived).toBe(true);
    expect(prisma.lab.delete).not.toHaveBeenCalled();
  });

  it("rejects publishing without cleanup and does not update the lab", async () => {
    requireAdmin.mockResolvedValue(admin);
    prisma.lab.findUnique.mockResolvedValue({
      id: "lab-1",
      slug: "lab-teste",
      diagram,
      body: body.replace(
        "## Limpeza\n\n### Console\n\nRemova.\n\n### CLI\n\n```bash\naws s3 rb s3://bucket\n```",
        "",
      ),
    });
    const response = await updateStatus(request("PATCH", { action: "publish" }), {
      params: Promise.resolve({ labId: "lab-1" }),
    });
    expect(response.status).toBe(400);
    expect(prisma.lab.update).not.toHaveBeenCalled();
  });

  it("returns 502 for malformed AI output and never stores it", async () => {
    requireAdmin.mockResolvedValue(admin);
    callAIWithTokenLimit.mockResolvedValue("{invalid");
    const response = await generateLab(
      request("POST", { services: ["S3"], certification: "SAA", difficulty: "easy" }),
    );
    expect(response.status).toBe(502);
    expect(prisma.lab.create).not.toHaveBeenCalled();
  });
});
