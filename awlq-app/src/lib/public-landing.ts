import { prisma } from "@/lib/prisma";
import { isValidUsername } from "@/lib/username";

type LandingFeature = {
  key: string;
  group: "estudar" | "competir" | "evoluir" | "comunidade";
  title: string;
  description: string;
  href: string;
  /** Slug of /art/icons/<icon>.png in the landing (may not exist; use emoji fallback). */
  icon: string;
  emoji: string;
};

export const LANDING_FEATURES: readonly LandingFeature[] = [
  {
    key: "simulado",
    group: "estudar",
    title: "Simulados",
    description: "Encare provas cronometradas para sua certificação AWS e revise suas respostas.",
    href: "/simulado",
    icon: "simulado",
    emoji: "🎯",
  },
  {
    key: "lab",
    group: "estudar",
    title: "Labs temáticos",
    description:
      "Cole um laboratório AWS, escolha um tema e deixe a IA transformar as etapas em uma missão.",
    href: "/lab",
    icon: "lab",
    emoji: "🧪",
  },
  {
    key: "kc",
    group: "estudar",
    title: "Knowledge Check",
    description: "Escolha os serviços AWS e teste seu domínio com questões focadas.",
    href: "/kc",
    icon: "kc",
    emoji: "🧠",
  },
  {
    key: "trilhas",
    group: "estudar",
    title: "Trilhas de aprendizagem",
    description: "Avance por etapas guiadas para dominar um tópico da AWS.",
    href: "/trilhas",
    icon: "trilhas",
    emoji: "🗺️",
  },
  {
    key: "biblioteca",
    group: "estudar",
    title: "Biblioteca",
    description: "Explore artigos, infográficos e outros materiais selecionados para estudar AWS.",
    href: "/biblioteca",
    icon: "biblioteca",
    emoji: "📚",
  },
  {
    key: "sprint",
    group: "estudar",
    title: "Sprint",
    description: "Mantenha o ritmo com sessões de questões de 3, 5 ou 10 minutos.",
    href: "/sprint",
    icon: "sprint",
    emoji: "⏱️",
  },
  {
    key: "arena",
    group: "competir",
    title: "Arena",
    description: "Enfrente chefões da AWS e cause dano a cada resposta certa.",
    href: "/arena",
    icon: "arena",
    emoji: "⚔️",
  },
  {
    key: "desafio-semanal",
    group: "competir",
    title: "Desafio semanal",
    description: "Encare as mesmas questões que a comunidade e ganhe XP extra.",
    href: "/desafio-semanal",
    icon: "desafio-semanal",
    emoji: "🏁",
  },
  {
    key: "leaderboard",
    group: "competir",
    title: "Ranking",
    description: "Veja quem tem mais XP acumulado no ranking em tempo real.",
    href: "/leaderboard",
    icon: "leaderboard",
    emoji: "🏆",
  },
  {
    key: "jornada",
    group: "evoluir",
    title: "Jornada do Herói",
    description: "Desbloqueie simulados rumo à sua certificação, do iniciante ao chefão final.",
    href: "/jornada",
    icon: "jornada",
    emoji: "🧭",
  },
  {
    key: "revisao",
    group: "evoluir",
    title: "Revisão",
    description: "Pratique os serviços AWS em que você teve mais dificuldade nos simulados.",
    href: "/revisao",
    icon: "revisao",
    emoji: "🔁",
  },
  {
    key: "flashcards",
    group: "evoluir",
    title: "Flashcards",
    description:
      "Fixe conceitos da AWS com cartões que voltam na hora certa pela repetição espaçada.",
    href: "/flashcards",
    icon: "flashcards",
    emoji: "🗂️",
  },
  {
    key: "mentor",
    group: "evoluir",
    title: "Mentor IA",
    description: "Tire dúvidas sobre AWS e receba sugestões de estudo com base no seu histórico.",
    href: "/mentor",
    icon: "mentor",
    emoji: "🤖",
  },
  {
    key: "quiz-diario",
    group: "evoluir",
    title: "Quiz diário",
    description:
      "Libere quizzes de cinco questões com um selo de certificação e ganhe XP ao praticar.",
    href: "/quiz-diario",
    icon: "quiz-diario",
    emoji: "📅",
  },
  {
    key: "achievements",
    group: "evoluir",
    title: "Conquistas",
    description:
      "Desbloqueie conquistas ao bater metas de estudo e compartilhe os marcos que alcançar.",
    href: "/achievements",
    icon: "conquistas",
    emoji: "🏅",
  },
  {
    key: "noticias",
    group: "comunidade",
    title: "Notícias",
    description: "Acompanhe notícias do blog da AWS e artigos da comunidade dev.to.",
    href: "/noticias",
    icon: "noticias",
    emoji: "📰",
  },
  {
    key: "changelog",
    group: "comunidade",
    title: "Changelog",
    description: "Confira as novidades e correções de cada versão na aba Changelog do App.",
    href: "/changelog",
    icon: "changelog",
    emoji: "📋",
  },
  {
    key: "players",
    group: "comunidade",
    title: "Perfis de jogadores",
    description: "Encontre jogadores pelo ranking e explore seus níveis, selos e conquistas.",
    href: "/leaderboard",
    icon: "players",
    emoji: "👥",
  },
];

export async function getPublicLandingReviews() {
  const where = { status: "approved", publicConsent: true } as const;
  const [rows, summary] = await prisma.$transaction(
    [
      prisma.appReview.findMany({
        where: { ...where, user: { username: { not: null } } },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        take: 12,
        select: {
          id: true,
          rating: true,
          text: true,
          locale: true,
          featured: true,
          createdAt: true,
          user: {
            select: { username: true, profile: { select: { avatarUrl: true } }, image: true },
          },
        },
      }),
      prisma.appReview.aggregate({ where, _count: true, _avg: { rating: true } }),
    ],
    { isolationLevel: "RepeatableRead" },
  );

  return {
    reviews: rows.flatMap(({ id, rating, text, locale, featured, createdAt, user }) =>
      user.username && isValidUsername(user.username)
        ? [
            {
              id,
              rating,
              text,
              name: user.username,
              avatarUrl: user.profile?.avatarUrl ?? user.image ?? null,
              locale,
              featured,
              createdAt: createdAt.toISOString(),
            },
          ]
        : [],
    ),
    reviewsSummary: {
      count: summary._count,
      average: summary._avg.rating === null ? null : Math.round(summary._avg.rating * 10) / 10,
    },
  };
}

export const PUBLIC_REVIEWS_PAGE_SIZE = 12;

/** Página do mural público: mesmos filtros da landing, com filtro opcional por nota e distribuição das notas. */
export async function getPublicReviewsPage(page: number, rating?: number) {
  const where = {
    status: "approved",
    publicConsent: true,
    user: { username: { not: null } },
  } as const;
  const filtered = rating ? { ...where, rating } : where;
  const [rows, total, groups] = await prisma.$transaction(
    [
      prisma.appReview.findMany({
        where: filtered,
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * PUBLIC_REVIEWS_PAGE_SIZE,
        take: PUBLIC_REVIEWS_PAGE_SIZE,
        select: {
          id: true,
          rating: true,
          text: true,
          locale: true,
          featured: true,
          createdAt: true,
          user: {
            select: { username: true, profile: { select: { avatarUrl: true } }, image: true },
          },
        },
      }),
      prisma.appReview.count({ where: filtered }),
      prisma.appReview.groupBy({
        by: ["rating"],
        where,
        _count: { _all: true },
        orderBy: { rating: "desc" },
      }),
    ],
    { isolationLevel: "RepeatableRead" },
  );

  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const counted = groups.find((group) => group.rating === stars)?._count;
    return { rating: stars, count: typeof counted === "object" ? (counted._all ?? 0) : 0 };
  });
  return {
    reviews: rows.flatMap(({ id, rating, text, locale, featured, createdAt, user }) =>
      user.username && isValidUsername(user.username)
        ? [
            {
              id,
              rating,
              text,
              name: user.username,
              avatarUrl: user.profile?.avatarUrl ?? user.image ?? null,
              locale,
              featured,
              createdAt: createdAt.toISOString(),
            },
          ]
        : [],
    ),
    page,
    pageSize: PUBLIC_REVIEWS_PAGE_SIZE,
    total,
    pages: Math.max(1, Math.ceil(total / PUBLIC_REVIEWS_PAGE_SIZE)),
    distribution,
  };
}
