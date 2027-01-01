import { z } from "zod";

/** Ícones oficiais da AWS em `public/aws/<nome>.svg`. */
export const LAB_ICONS = [
  "api-gateway",
  "bedrock",
  "budgets",
  "client",
  "cloudfront",
  "cloudtrail",
  "cloudwatch",
  "dynamodb",
  "ec2",
  "elastic-load-balancing",
  "email",
  "iam",
  "iam-role",
  "internet-gateway",
  "lambda",
  "nova",
  "s3",
  "s3-vectors",
  "sns",
  "sqs",
  "step-functions",
  "sts",
  "user",
] as const;

/** Molduras do padrão da AWS. `generic` é a tracejada, sem ícone. */
export const LAB_GROUP_KINDS = [
  "cloud",
  "account",
  "vpc",
  "public-subnet",
  "private-subnet",
  "auto-scaling",
  "generic",
] as const;

const id = z.string().regex(/^[a-z0-9-]{1,40}$/);
const cell = z.number().int().min(0).max(5);

/**
 * Diagrama de arquitetura do lab: ícones em uma grade, molduras aninhadas e setas numeradas.
 * As validações evitam desenhos ilegíveis, com seta por cima de ícone ou moldura errada.
 */
export const labDiagramSchema = z
  .object({
    nodes: z
      .array(
        z.object({
          id,
          label: z.string().trim().min(1).max(20),
          service: z.string().trim().min(1).max(20),
          icon: z.enum(LAB_ICONS),
          col: cell,
          row: cell,
          /** Moldura mais interna. Sem ela, o item fica fora da AWS. */
          group: id.optional(),
        }),
      )
      .min(2)
      .max(14),
    groups: z
      .array(
        z.object({
          id,
          label: z.string().trim().min(1).max(22),
          kind: z.enum(LAB_GROUP_KINDS),
          parent: id.optional(),
        }),
      )
      .min(1)
      .max(8),
    edges: z
      .array(z.object({ from: id, to: id, label: z.string().trim().min(3).max(120) }))
      .min(1)
      .max(14),
  })
  .superRefine((diagram, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const nodes = new Map(diagram.nodes.map((node) => [node.id, node]));
    const groups = new Map(diagram.groups.map((group) => [group.id, group]));

    if (nodes.size !== diagram.nodes.length) fail("Há itens com o mesmo id.");
    if (groups.size !== diagram.groups.length) fail("Há molduras com o mesmo id.");
    const cells = new Set(diagram.nodes.map((node) => `${node.col}:${node.row}`));
    if (cells.size !== diagram.nodes.length) fail("Há dois itens na mesma posição.");
    if (diagram.groups.filter((group) => group.kind === "cloud").length !== 1) {
      fail("O diagrama precisa de uma moldura AWS Cloud.");
    }

    // Sem uma árvore válida não dá para medir as molduras.
    let validTree = true;
    for (const node of diagram.nodes) {
      if (node.group && !groups.has(node.group)) {
        validTree = false;
        fail(`O item "${node.id}" usa uma moldura que não existe.`);
      }
    }
    for (const group of diagram.groups) {
      const root = findRoot(group, groups);
      if (root?.kind !== "cloud") {
        validTree = false;
        fail(`A moldura "${group.id}" precisa estar dentro da AWS Cloud.`);
      }
    }
    if (validTree) {
      const areas = diagram.groups.map((group) => ({ group, area: getArea(group.id, diagram) }));
      for (const { group, area } of areas) {
        if (!area) {
          fail(`A moldura "${group.id}" está vazia.`);
          continue;
        }
        const intruder = diagram.nodes.find(
          (node) =>
            node.col >= area.minCol &&
            node.col <= area.maxCol &&
            node.row >= area.minRow &&
            node.row <= area.maxRow &&
            !isInside(node.group, group.id, groups),
        );
        if (intruder) fail(`O item "${intruder.id}" cai dentro da moldura "${group.id}".`);
      }
      areas.forEach((a, index) => {
        for (const b of areas.slice(index + 1)) {
          if (!a.area || !b.area) continue;
          const nested =
            isInside(a.group.id, b.group.id, groups) || isInside(b.group.id, a.group.id, groups);
          const apart =
            a.area.maxCol < b.area.minCol ||
            b.area.maxCol < a.area.minCol ||
            a.area.maxRow < b.area.minRow ||
            b.area.maxRow < a.area.minRow;
          if (!nested && !apart) {
            fail(`As molduras "${a.group.id}" e "${b.group.id}" se cruzam.`);
          }
        }
      });
    }

    const pairs = new Set<string>();
    for (const edge of diagram.edges) {
      const from = nodes.get(edge.from);
      const to = nodes.get(edge.to);
      if (!from || !to || from === to) {
        fail(`A seta "${edge.from}" → "${edge.to}" não liga dois itens.`);
        continue;
      }
      const pair = [edge.from, edge.to].sort().join("|");
      if (pairs.has(pair)) fail(`Há mais de uma seta entre "${edge.from}" e "${edge.to}".`);
      pairs.add(pair);
      const crossed = diagram.nodes.find(
        (node) => node !== from && node !== to && isOnPath(node, from, to),
      );
      if (crossed) {
        fail(`A seta "${edge.from}" → "${edge.to}" passa por cima de "${crossed.id}".`);
      }
    }
    const linked = new Set(diagram.edges.flatMap((edge) => [edge.from, edge.to]));
    for (const node of diagram.nodes) {
      if (!linked.has(node.id)) fail(`O item "${node.id}" não tem nenhuma seta.`);
    }
  });

export type LabDiagram = z.infer<typeof labDiagramSchema>;

type Cell = { col: number; row: number };
type Group = LabDiagram["groups"][number];
type Point = { x: number; y: number };
type GridArea = { minCol: number; maxCol: number; minRow: number; maxRow: number };
type GroupBox = {
  group: Group;
  area: GridArea;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

/** Moldura mais externa, ou `undefined` se a cadeia quebra ou dá voltas. */
function findRoot(group: Group, groups: Map<string, Group>): Group | undefined {
  let current: Group | undefined = group;
  for (let depth = 0; current && depth <= groups.size; depth++) {
    if (!current.parent) return current;
    current = groups.get(current.parent);
  }
  return undefined;
}

function isInside(groupId: string | undefined, target: string, groups: Map<string, Group>) {
  for (let current = groupId; current; current = groups.get(current)?.parent) {
    if (current === target) return true;
  }
  return false;
}

/** Células que a moldura ocupa, contando as molduras de dentro. */
function getArea(
  groupId: string,
  { nodes, groups }: Pick<LabDiagram, "nodes" | "groups">,
): GridArea | null {
  const byId = new Map(groups.map((group) => [group.id, group]));
  const members = nodes.filter((node) => isInside(node.group, groupId, byId));
  if (members.length === 0) return null;
  const cols = members.map((node) => node.col);
  const rows = members.map((node) => node.row);
  return {
    minCol: Math.min(...cols),
    maxCol: Math.max(...cols),
    minRow: Math.min(...rows),
    maxRow: Math.max(...rows),
  };
}

/** A seta segue pela linha de origem e só vira na coluna de destino. */
function isOnPath(point: Cell, from: Cell, to: Cell): boolean {
  if (from.col === to.col) {
    return (
      point.col === from.col &&
      point.row > Math.min(from.row, to.row) &&
      point.row < Math.max(from.row, to.row)
    );
  }
  const between = point.col > Math.min(from.col, to.col) && point.col < Math.max(from.col, to.col);
  return point.row === from.row && between;
}

const NODE = { width: 140, height: 92, icon: 52 };
/** Folga entre a moldura e o que está dentro dela. `top` guarda o ícone e o nome. */
const PADDING = { side: 14, top: 38, bottom: 14 };
/** Espaço livre entre colunas e linhas, onde ficam as viradas e os números. */
const LANE = { x: 34, y: 58 };
const MARGIN = 12;

export type LabDiagramLayout = ReturnType<typeof layoutLabDiagram>;

/** Posições em pixels do viewBox. A versão vertical gira a grade, para telas estreitas. */
export function layoutLabDiagram(source: LabDiagram, vertical = false) {
  const turned = source.nodes.map((node) =>
    vertical ? { ...node, col: node.row, row: node.col } : node,
  );
  const diagram = { ...source, nodes: turned };

  // De dentro para fora: cada moldura soma a sua folga à das que dividem a mesma borda.
  function getBox(group: Group): GroupBox {
    const area = getArea(group.id, diagram)!;
    const children = source.groups.filter((item) => item.parent === group.id).map(getBox);
    const inset = (edge: keyof GridArea, side: "left" | "right" | "top" | "bottom") =>
      Math.max(0, ...children.filter((c) => c.area[edge] === area[edge]).map((c) => c[side]));
    return {
      group,
      area,
      left: inset("minCol", "left") + PADDING.side,
      right: inset("maxCol", "right") + PADDING.side,
      top: inset("minRow", "top") + PADDING.top,
      bottom: inset("maxRow", "bottom") + PADDING.bottom,
    };
  }
  const allBoxes = source.groups.map(getBox);

  const before = (edge: "minCol" | "minRow", side: "left" | "top", index: number) =>
    Math.max(0, ...allBoxes.filter((b) => b.area[edge] === index).map((b) => b[side]));
  const after = (edge: "maxCol" | "maxRow", side: "right" | "bottom", index: number) =>
    Math.max(0, ...allBoxes.filter((b) => b.area[edge] === index).map((b) => b[side]));

  const colCount = Math.max(...turned.map((node) => node.col)) + 1;
  const rowCount = Math.max(...turned.map((node) => node.row)) + 1;
  const colX: number[] = [];
  const rowY: number[] = [];
  /** Centro do corredor à esquerda da coluna / acima da linha. */
  const laneX: number[] = [];
  const laneY: number[] = [];
  let x = MARGIN;
  for (let col = 0; col < colCount; col++) {
    if (col > 0) {
      laneX[col] = x + LANE.x / 2;
      x += LANE.x;
    }
    colX[col] = x + before("minCol", "left", col);
    x = colX[col] + NODE.width + after("maxCol", "right", col);
  }
  let y = MARGIN;
  for (let row = 0; row < rowCount; row++) {
    if (row > 0) {
      laneY[row] = y + LANE.y / 2;
      y += LANE.y;
    }
    rowY[row] = y + before("minRow", "top", row);
    y = rowY[row] + NODE.height + after("maxRow", "bottom", row);
  }

  const nodes = turned.map((node) => ({ ...node, x: colX[node.col], y: rowY[node.row] }));
  const byId = new Map(nodes.map((node) => [node.id, node]));

  const groups = allBoxes
    .map(({ group, area, left, right, top, bottom }) => ({
      ...group,
      x: colX[area.minCol] - left,
      y: rowY[area.minRow] - top,
      width: colX[area.maxCol] + NODE.width + right - colX[area.minCol] + left,
      height: rowY[area.maxRow] + NODE.height + bottom - rowY[area.minRow] + top,
    }))
    // As de fora primeiro, para as de dentro aparecerem por cima.
    .sort((a, b) => b.width * b.height - a.width * a.height);

  /** Lado por onde a seta sai: na vertical do celular, linhas diferentes saem por cima ou por baixo. */
  const getExit = (from: Cell, to: Cell) => {
    const right = Math.sign(to.col - from.col);
    const down = Math.sign(to.row - from.row);
    return right === 0 || (vertical && down !== 0) ? { right: 0, down } : { right, down: 0 };
  };

  const edges = source.edges.map((edge, index) => {
    const from = byId.get(edge.from)!;
    const to = byId.get(edge.to)!;
    const { right, down } = getExit(from, to);
    // Outra seta sai pelo lado onde esta chega: a chegada desloca para as duas não se cobrirem.
    const shared = source.edges.some((other) => {
      if (other.from !== edge.to) return false;
      const exit = getExit(to, byId.get(other.to)!);
      return exit.right === -right && exit.down === -down;
    });
    const shift = shared ? 14 : 0;

    let points: Point[];
    let badge: Point;
    if (down !== 0) {
      const start = getAnchor(from, 0, down);
      const end = getAnchor(to, 0, -down);
      end.x += shift * Math.sign(from.col - to.col);
      const turn = laneY[down > 0 ? to.row : to.row + 1];
      points =
        start.x === end.x
          ? [start, end]
          : [start, { x: start.x, y: turn }, { x: end.x, y: turn }, end];
      badge = { x: (start.x + end.x) / 2, y: turn };
    } else {
      const start = getAnchor(from, right, 0);
      const end = getAnchor(to, -right, 0);
      end.y += shift * Math.sign(from.row - to.row);
      const turn = laneX[right > 0 ? to.col : to.col + 1];
      points =
        start.y === end.y
          ? [start, end]
          : [start, { x: turn, y: start.y }, { x: turn, y: end.y }, end];
      badge = { x: turn, y: (start.y + end.y) / 2 };
    }
    return { ...edge, number: index + 1, points, badge };
  });

  return { width: x + MARGIN, height: y + MARGIN, node: NODE, nodes, groups, edges };
}

/** Onde a seta encosta: na altura do ícone pelos lados, ou acima do ícone e abaixo do texto. */
function getAnchor(node: Point, right: number, down: number): Point {
  const center = node.x + NODE.width / 2;
  if (right !== 0) {
    return { x: center + right * (NODE.icon / 2 + 6), y: node.y + NODE.icon / 2 };
  }
  return { x: center, y: down > 0 ? node.y + NODE.height + 2 : node.y - 6 };
}
