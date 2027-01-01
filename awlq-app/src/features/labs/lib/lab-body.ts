/**
 * O corpo do lab é um markdown só, com títulos fixos, para o admin e a IA editarem o mesmo texto:
 *
 *   ## Objetivo
 *   ## Pré-requisitos
 *   ## Etapa: <nome>        (uma ou mais; cada uma com ### Console, ### CLI e ### Conferir)
 *   ## Limpeza              (com ### Console e ### CLI)
 *   ## Fontes
 */
export type LabStep = {
  id: string;
  title: string;
  intro: string;
  console: string;
  cli: string;
  check: string;
};

export type LabBody = {
  objective: string;
  prerequisites: string;
  /** A limpeza é sempre a última etapa. */
  steps: LabStep[];
  sources: string;
};

export const CLEANUP_STEP_ID = "limpeza";
const STEP_PREFIX = /^Etapa:\s*(.+)$/i;

type Section = { title: string; text: string };

/** Divide pelo nível de título pedido, sem confundir `#` de comentário dentro de bloco de código. */
function splitByHeading(markdown: string, marker: "##" | "###"): [string, Section[]] {
  const intro: string[] = [];
  const sections: { title: string; lines: string[] }[] = [];
  let fence: string | null = null;

  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (mark && !fence) fence = mark;
    else if (mark && fence && mark.startsWith(fence)) fence = null;
    else if (!fence && line.startsWith(`${marker} `)) {
      sections.push({ title: line.slice(marker.length).trim(), lines: [] });
      continue;
    }
    (sections.at(-1)?.lines ?? intro).push(line);
  }
  return [
    intro.join("\n").trim(),
    sections.map(({ title, lines }) => ({ title, text: lines.join("\n").trim() })),
  ];
}

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function toStep(title: string, text: string, id = slugify(title)): LabStep {
  const [intro, parts] = splitByHeading(text, "###");
  const part = (name: string) =>
    parts.find((item) => item.title.toLowerCase() === name)?.text ?? "";
  return {
    id,
    title,
    intro,
    console: part("console"),
    cli: part("cli"),
    check: part("conferir"),
  };
}

export function parseLabBody(markdown: string): LabBody {
  const [, sections] = splitByHeading(markdown, "##");
  const text = (name: string) =>
    sections.find((section) => section.title.toLowerCase() === name)?.text ?? "";
  const steps = sections.flatMap((section) => {
    const title = section.title.match(STEP_PREFIX)?.[1];
    return title ? [toStep(title.trim(), section.text)] : [];
  });
  const cleanup = text("limpeza");
  if (cleanup) steps.push(toStep("Limpeza", cleanup, CLEANUP_STEP_ID));

  return {
    objective: text("objetivo"),
    prerequisites: text("pré-requisitos"),
    steps,
    sources: text("fontes"),
  };
}

/** Problemas que impedem a publicação. Lista vazia quando o corpo está completo. */
export function findLabBodyProblems(markdown: string): string[] {
  const body = parseLabBody(markdown);
  const problems: string[] = [];
  if (!body.objective) problems.push("Falta a seção Objetivo.");
  if (!body.prerequisites) problems.push("Falta a seção Pré-requisitos.");
  if (!body.sources) problems.push("Falta a seção Fontes.");

  const cleanup = body.steps.find((step) => step.id === CLEANUP_STEP_ID);
  if (!cleanup) problems.push("Falta a seção Limpeza.");
  if (body.steps.length - (cleanup ? 1 : 0) < 2)
    problems.push("São necessárias ao menos 2 etapas.");
  if (new Set(body.steps.map((step) => step.id)).size !== body.steps.length) {
    problems.push("Há etapas com o mesmo nome.");
  }
  for (const step of body.steps) {
    if (!step.id) problems.push(`A etapa "${step.title}" precisa de um nome com letras.`);
    if (!step.console) problems.push(`Falta o Console na etapa "${step.title}".`);
    if (!step.cli) problems.push(`Falta a CLI na etapa "${step.title}".`);
    if (step !== cleanup && !step.check) {
      problems.push(`Falta o Conferir na etapa "${step.title}".`);
    }
  }
  return problems;
}
