import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findLabBodyProblems, parseLabBody } from "@/features/labs/lib/lab-body";
import {
  LAB_GROUP_KINDS,
  LAB_ICONS,
  labDiagramSchema,
  layoutLabDiagram,
} from "@/features/labs/lib/lab-diagram";
import { LAB_CERTIFICATIONS } from "@/features/labs/lib/labs";
import { CURATED_LABS, readCuratedLabBody } from "../../prisma/labs";

describe("labs da equipe", () => {
  it("são 10, com pelo menos 3 de cada dificuldade e slug único", () => {
    expect(new Set(CURATED_LABS.map((lab) => lab.slug)).size).toBe(10);
    for (const level of ["easy", "medium", "hard"]) {
      expect(CURATED_LABS.filter((lab) => lab.difficulty === level).length).toBeGreaterThan(2);
    }
  });

  it("todo texto tem um lab, e o contrário", () => {
    const files = readdirSync("prisma/labs").filter((file) => file.endsWith(".md"));
    expect(files.sort()).toEqual(CURATED_LABS.map((lab) => `${lab.slug}.md`).sort());
  });

  it.each(CURATED_LABS)("$slug está completo e tem diagrama válido", (lab) => {
    expect(findLabBodyProblems(readCuratedLabBody(lab.slug))).toEqual([]);
    const result = labDiagramSchema.safeParse(lab.diagram);
    expect(result.error?.issues.map((issue) => issue.message) ?? []).toEqual([]);
    for (const code of lab.certifications) expect(LAB_CERTIFICATIONS).toHaveProperty(code);
  });
});

describe("leitor do passo a passo", () => {
  const step = (name: string) =>
    `## Etapa: ${name}\n\nTexto.\n\n### Console\n\n1. Clique.\n\n### CLI\n\n\`\`\`bash\n## não é título\n### CLI\naws s3 ls\n\`\`\`\n\n### Conferir\n\nPronto.`;
  const valid = [
    "## Objetivo\n\nAprender.",
    "## Pré-requisitos\n\n- Conta",
    step("Criação"),
    step("Teste"),
    "## Limpeza\n\n### Console\n\nApague.\n\n### CLI\n\n`rm`",
    "## Fontes\n\n- AWS",
  ].join("\n\n");

  it("separa as etapas e ignora títulos dentro de código, inclusive com CRLF", () => {
    const body = parseLabBody(valid.replace(/\n/g, "\r\n"));
    expect(body.steps.map((item) => item.id)).toEqual(["criacao", "teste", "limpeza"]);
    expect(body.steps[0]).toMatchObject({
      intro: "Texto.",
      console: "1. Clique.",
      check: "Pronto.",
    });
    expect(body.steps[0].cli).toContain("## não é título\n### CLI\naws s3 ls");
    expect(findLabBodyProblems(valid)).toEqual([]);
  });

  it("aponta o que falta para publicar", () => {
    expect(findLabBodyProblems(valid.replace("## Limpeza", "## Outra"))).toContain(
      "Falta a seção Limpeza.",
    );
    expect(findLabBodyProblems(valid.replace("Etapa: Teste", "Etapa: Criação"))).toContain(
      "Há etapas com o mesmo nome.",
    );
    expect(findLabBodyProblems("")).not.toEqual([]);
  });
});

describe("diagrama", () => {
  const node = (id: string, col: number, row = 0, group = "aws") => ({
    id,
    label: id,
    service: "S3",
    icon: "s3" as const,
    col,
    row,
    group,
  });
  const edge = (from: string, to: string) => ({ from, to, label: "Passa dados." });

  const cloud = { id: "aws", label: "AWS Cloud", kind: "cloud" };
  const box = (id: string, parent?: string) => ({ id, label: id, kind: "generic", parent });
  const parse = (nodes: unknown[], edges: unknown[], groups: unknown[] = [cloud]) =>
    labDiagramSchema.safeParse({ nodes, edges, groups }).success;
  const line = [node("a", 0), node("b", 1), node("c", 2)];
  const path = [edge("a", "b"), edge("b", "c")];

  it("aceita um diagrama certo", () => {
    expect(parse(line, path)).toBe(true);
  });

  it.each([
    ["seta por cima de outro item", line, [edge("a", "c"), edge("a", "b")]],
    [
      "virada que passa por cima de outro item",
      [...line, node("d", 2, 1)],
      [...path, edge("a", "d")],
    ],
    ["seta para item inexistente", line, [...path, edge("a", "x")]],
    ["itens na mesma posição", [node("a", 0), node("b", 0)], [edge("a", "b")]],
    ["item sem seta", line, [edge("a", "b")]],
    ["moldura inexistente", [node("a", 0, 0, "x"), node("b", 1)], [edge("a", "b")]],
    ["diagrama sem AWS Cloud", line, path, [{ ...cloud, kind: "vpc" }]],
    ["moldura vazia", line, path, [cloud, box("g", "aws")]],
    [
      "moldura fora da AWS Cloud",
      [...line.slice(0, 2), node("c", 2, 0, "g")],
      path,
      [cloud, box("g")],
    ],
    [
      "molduras em círculo",
      [...line.slice(0, 2), node("c", 2, 0, "g")],
      path,
      [cloud, box("g", "h"), box("h", "g")],
    ],
    [
      "item dentro da moldura errada",
      [node("a", 0, 0, "g"), node("b", 1), node("c", 2, 0, "g")],
      path,
      [cloud, box("g", "aws")],
    ],
  ])("recusa %s", (_name, nodes, edges, groups?: unknown[]) => {
    expect(parse(nodes, edges, groups)).toBe(false);
  });

  it("todo ícone e toda moldura têm o arquivo da AWS", () => {
    const names = [
      ...LAB_ICONS,
      ...LAB_GROUP_KINDS.filter((kind) => kind !== "generic").map((kind) => `group-${kind}`),
    ];
    expect(names.filter((name) => !existsSync(`public/aws/${name}.svg`))).toEqual([]);
  });

  it("a moldura de dentro cabe na de fora", () => {
    for (const { diagram } of CURATED_LABS) {
      for (const layout of [layoutLabDiagram(diagram), layoutLabDiagram(diagram, true)]) {
        for (const inner of layout.groups) {
          const outer = layout.groups.find((group) => group.id === inner.parent);
          if (!outer) continue;
          expect(inner.x).toBeGreaterThan(outer.x);
          expect(inner.y).toBeGreaterThan(outer.y);
          expect(inner.x + inner.width).toBeLessThan(outer.x + outer.width);
          expect(inner.y + inner.height).toBeLessThan(outer.y + outer.height);
        }
      }
    }
  });

  it("gira a grade no celular e mantém tudo dentro do desenho", () => {
    for (const { diagram } of CURATED_LABS) {
      const wide = layoutLabDiagram(diagram);
      const tall = layoutLabDiagram(diagram, true);
      expect(tall.width).toBeLessThan(wide.width);
      for (const layout of [wide, tall]) {
        for (const box of layout.groups) {
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.y).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(layout.width);
          expect(box.y + box.height).toBeLessThanOrEqual(layout.height);
        }
      }
    }
  });
});
