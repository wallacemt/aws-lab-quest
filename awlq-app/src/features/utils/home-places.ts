import { ALL_APP_MODES, type GameMode } from "@/features/utils/home-apps";

export const DAILY_QUIZ_MODE: GameMode = {
  id: "quiz-diario",
  title: "Quiz Diário",
  description: "5 questões rápidas por dia para manter o ritmo e ganhar XP extra.",
  cta: "Responder Quiz",
};

export const JORNADA_MODE: GameMode = {
  id: "jornada",
  title: "Jornada do Herói",
  description:
    "Enfrente packs de simulado em ordem crescente de dificuldade, derrote o BOSS e conquiste a certificação.",
  cta: "Entrar na Jornada",
};

/** Lugar da cidade de cada ferramenta. A ilustração fica em /town/places/<id>.webp. */
export const PLACE_NAMES: Record<string, string> = {
  simulado: "Casa das provas",
  lab: "Oficina dos Labs",
  kc: "Mesa de estudos",
  revisao: "Sala de leitura",
  flashcards: "Loja de cards",
  sprint: "Café da cidade",
  arena: "Arena",
  trilhas: "Caminho das nuvens",
  "desafio-semanal": "Praça do Pódio",
  biblioteca: "Biblioteca",
  mentor: "Torre da coruja",
  noticias: "Mural da cidade",
  "quiz-diario": "Janela do Nimbo",
  jornada: "Mural de troféus",
};

type Box = { left: number; top: number; width: number; height: number };

export type StreetBuilding = {
  id: string;
  label: string;
  /** O que o Nimbo diz ao chegar. */
  line: string;
  /** Área do prédio em % de main-street.webp. */
  box: Box;
  /** Área em % de main-street-mobile.webp. A arte do celular só tem três prédios. */
  mobile?: Box;
};

export const STREET_BUILDINGS: StreetBuilding[] = [
  {
    id: "arena",
    label: "Arena",
    line: "Pronto para enfrentar um boss?",
    box: { left: 0.5, top: 25, width: 17.5, height: 36.5 },
    mobile: { left: 0, top: 50, width: 28, height: 33 },
  },
  {
    id: "desafio-semanal",
    label: "Desafio",
    line: "O troféu da semana está aqui.",
    box: { left: 18.5, top: 30, width: 11, height: 31.5 },
    mobile: { left: 73, top: 53, width: 27, height: 30 },
  },
  {
    id: "simulado",
    label: "Simulado",
    line: "Vamos treinar para a prova?",
    box: { left: 30, top: 34, width: 11.3, height: 27.5 },
  },
  {
    id: "biblioteca",
    label: "Biblioteca",
    line: "Tem material novo nas estantes?",
    box: { left: 41.8, top: 12, width: 19.6, height: 49.5 },
    mobile: { left: 28, top: 42, width: 45, height: 41 },
  },
  {
    id: "mentor",
    label: "Mentor",
    line: "A coruja sabe por onde ir.",
    box: { left: 62.3, top: 6, width: 11.3, height: 55.5 },
  },
  {
    id: "flashcards",
    label: "Flashcards",
    line: "Hora de refrescar a memória.",
    box: { left: 74, top: 34, width: 14, height: 27.5 },
  },
  {
    id: "noticias",
    label: "Notícias",
    line: "Chegou carta da AWS!",
    box: { left: 88.5, top: 31, width: 11, height: 30.5 },
  },
];

export type NextStep = { id: string; title: string; reason: string };

const MODES = new Map([...ALL_APP_MODES, DAILY_QUIZ_MODE].map((mode) => [mode.id, mode]));

/** Até três próximos passos, do mais urgente ao mais geral. `enabled` são os modos ligados pelo admin. */
export function pickNextSteps(state: {
  quizAvailable: boolean;
  flashcardsDue: number;
  streak: { streakDays: number; studiedToday: boolean } | null;
  enabled: string[];
  highlighted: string[];
}): NextStep[] {
  const { quizAvailable, flashcardsDue, streak, enabled, highlighted } = state;
  const steps = new Map<string, string>();
  const add = (id: string, reason: string) => {
    if (enabled.includes(id) && !steps.has(id)) steps.set(id, reason);
  };

  if (quizAvailable)
    steps.set("quiz-diario", "Responda antes da meia-noite para ganhar o XP de hoje.");
  if (flashcardsDue > 0) {
    add(
      "flashcards",
      flashcardsDue === 1
        ? "1 card para revisar hoje."
        : `${flashcardsDue} cards para revisar hoje.`,
    );
  }
  if (streak && !streak.studiedToday) {
    add(
      "sprint",
      streak.streakDays > 0
        ? "Uma sessão curta mantém sua sequência."
        : "Uma sessão curta começa uma sequência.",
    );
  }
  for (const id of highlighted) add(id, "Em destaque na cidade.");
  add("simulado", "Veja como você está para a prova.");

  return [...steps].slice(0, 3).map(([id, reason]) => ({
    id,
    reason,
    title: MODES.get(id)?.title ?? id,
  }));
}
