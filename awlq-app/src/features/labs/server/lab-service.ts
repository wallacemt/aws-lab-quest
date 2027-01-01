import { getOrCreateActiveJourney } from "@/lib/certification-journey";
import { applyLabRewards } from "@/lib/lab-rewards";
import { prisma } from "@/lib/prisma";
import type { Task } from "@/lib/types";
import { applyWeightedXp, listXpWeightsByActivity, resolveXpWeight } from "@/lib/xp-weights";
import { parseLabBody } from "../lib/lab-body";
import { labDiagramSchema } from "../lib/lab-diagram";
import { getLabXp, REQUIRED_LAB_SLUG, type LabCardData } from "../lib/labs";

const LAB_THEME = "Oficina dos Labs";

export async function listPublishedLabs(userId?: string): Promise<LabCardData[]> {
  const [labs, progress] = await Promise.all([
    prisma.lab.findMany({
      where: { status: "published" },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    }),
    userId ? prisma.labProgress.findMany({ where: { userId } }) : [],
  ]);
  const progressByLab = new Map(progress.map((item) => [item.labId, item]));
  const required = labs.find((lab) => lab.slug === REQUIRED_LAB_SLUG);
  const unlocked = !required || Boolean(progressByLab.get(required.id)?.completedAt);
  // O obrigatório abre a lista, qualquer que seja a ordem definida pelo admin.
  const ordered = required ? [required, ...labs.filter((lab) => lab !== required)] : labs;

  return ordered.map((lab) => {
    const steps = parseLabBody(lab.body).steps;
    const mine = progressByLab.get(lab.id);
    return {
      slug: lab.slug,
      required: lab === required,
      locked: !unlocked && lab !== required,
      title: lab.title,
      summary: lab.summary,
      difficulty: lab.difficulty,
      estimatedMinutes: lab.estimatedMinutes,
      estimatedCost: lab.estimatedCost,
      certifications: lab.certifications,
      services: lab.services,
      stepCount: steps.length,
      doneCount: steps.filter((step) => mine?.completedSteps.includes(step.id)).length,
      completed: Boolean(mine?.completedAt),
    };
  });
}

/** Sem o lab obrigatório publicado, nada fica bloqueado. */
export async function isLabLocked(slug: string, userId?: string): Promise<boolean> {
  if (slug === REQUIRED_LAB_SLUG) return false;
  const required = await prisma.lab.findFirst({
    where: { slug: REQUIRED_LAB_SLUG, status: "published" },
    select: { id: true },
  });
  if (!required) return false;
  if (!userId) return true;
  const progress = await prisma.labProgress.findUnique({
    where: { userId_labId: { userId, labId: required.id } },
    select: { completedAt: true },
  });
  return !progress?.completedAt;
}

export async function getPublishedLab(slug: string, userId?: string) {
  const lab = await prisma.lab.findFirst({ where: { slug, status: "published" } });
  if (!lab) return null;

  const progress = userId
    ? await prisma.labProgress.findUnique({ where: { userId_labId: { userId, labId: lab.id } } })
    : null;
  const body = parseLabBody(lab.body);
  return {
    slug: lab.slug,
    title: lab.title,
    summary: lab.summary,
    difficulty: lab.difficulty,
    estimatedMinutes: lab.estimatedMinutes,
    estimatedCost: lab.estimatedCost,
    certifications: lab.certifications,
    services: lab.services,
    diagram: labDiagramSchema.parse(lab.diagram),
    body,
    // Etapas renomeadas pelo admin saem da conta.
    completedSteps: body.steps
      .map((step) => step.id)
      .filter((id) => progress?.completedSteps.includes(id)),
    completed: Boolean(progress?.completedAt),
  };
}

export type LabDetail = NonNullable<Awaited<ReturnType<typeof getPublishedLab>>>;

/** Troca a lista de etapas feitas. Devolve `null` quando o lab não está publicado. */
export async function saveLabProgress(userId: string, slug: string, steps: string[]) {
  const lab = await prisma.lab.findFirst({
    where: { slug, status: "published" },
    select: { id: true, body: true },
  });
  if (!lab) return null;
  if (await isLabLocked(slug, userId)) return "locked" as const;

  const completedSteps = parseLabBody(lab.body)
    .steps.map((step) => step.id)
    .filter((id) => steps.includes(id));
  await prisma.labProgress.upsert({
    where: { userId_labId: { userId, labId: lab.id } },
    create: { userId, labId: lab.id, completedSteps },
    update: { completedSteps },
  });
  return completedSteps;
}

type CompleteLabResult =
  | { status: "not-found" | "locked" | "incomplete" | "already-completed" }
  | ({ status: "completed"; xp: number } & Awaited<ReturnType<typeof applyLabRewards>>);

/** Conclui o lab e dá o XP uma única vez, mesmo com pedidos repetidos ao mesmo tempo. */
export async function completeLab(
  user: { id: string; name: string },
  slug: string,
): Promise<CompleteLabResult> {
  const lab = await prisma.lab.findFirst({ where: { slug, status: "published" } });
  if (!lab) return { status: "not-found" };
  if (await isLabLocked(slug, user.id)) return { status: "locked" };

  const { steps } = parseLabBody(lab.body);
  const progress = await prisma.labProgress.findUnique({
    where: { userId_labId: { userId: user.id, labId: lab.id } },
  });
  if (progress?.completedAt) return { status: "already-completed" };
  if (!progress || steps.some((step) => !progress.completedSteps.includes(step.id))) {
    return { status: "incomplete" };
  }

  const [weights, journey, profile] = await Promise.all([
    listXpWeightsByActivity("LAB"),
    getOrCreateActiveJourney(user.id),
    prisma.userProfile.findUnique({
      where: { userId: user.id },
      select: { certification: true },
    }),
  ]);
  const service = lab.services[0] ?? "AWS";
  const xp = applyWeightedXp(
    getLabXp(lab.difficulty, steps.length),
    resolveXpWeight(weights, { activityType: "LAB", topic: service, difficulty: lab.difficulty }),
  );
  const taskSnapshot: Task[] = steps.map((step, index) => ({
    id: index + 1,
    title: step.title,
    mission: "",
    service,
    analogy: "",
    steps: [],
    difficulty: lab.difficulty,
    completed: true,
  }));

  const item = await prisma.$transaction(async (tx) => {
    // Só um pedido consegue trocar `completedAt` de vazio para preenchido.
    const claimed = await tx.labProgress.updateMany({
      where: { id: progress.id, completedAt: null },
      data: { completedAt: new Date() },
    });
    if (claimed.count === 0) return null;
    return tx.questHistory.create({
      data: {
        userId: user.id,
        title: lab.title,
        theme: LAB_THEME,
        xp,
        tasksCount: steps.length,
        taskSnapshot,
        completedAt: new Date(),
        certification: profile?.certification ?? "",
        userName: user.name,
        journeyId: journey.id,
      },
    });
  });
  if (!item) return { status: "already-completed" };

  return { status: "completed", xp, ...(await applyLabRewards(user.id, item)) };
}
