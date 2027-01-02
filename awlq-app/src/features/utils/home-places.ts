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

/** Lugar da cidade de cada ferramenta. A ilustração fica em /town/modes/<id>.webp. */
export const PLACE_NAMES: Record<string, string> = {
  simulado: "Casa das provas",
  lab: "Oficina dos Labs",
  kc: "Mesa de estudos",
  revisao: "Sala de leitura",
  flashcards: "Loja de cards",
  sprint: "Bonde expresso",
  arena: "Arena",
  trilhas: "Caminho das nuvens",
  "desafio-semanal": "Praça do Pódio",
  biblioteca: "Biblioteca",
  mentor: "Torre da coruja",
  noticias: "Central dos correios",
  "quiz-diario": "Sótão do Nimbo",
  jornada: "Castelo da tempestade",
};

type Box = { left: number; top: number; width: number; height: number };

export type StreetBuilding = {
  id: string;
  label: string;
  /** O que o Nimbo diz ao chegar. */
  line: string;
  /** Área do prédio em % de city-square.webp. */
  box: Box;
  /** Área em % de city-square-mobile.webp. O correio não aparece na arte do celular. */
  mobile?: Box;
  /** No celular as placas alternam entre o alto e a porta, para caberem lado a lado. */
  highSign?: boolean;
};

export const STREET_BUILDINGS: StreetBuilding[] = [
  {
    id: "arena",
    label: "Arena",
    line: "Pronto para enfrentar um boss?",
    box: { left: 0.8, top: 20, width: 17.4, height: 41 },
    mobile: { left: 1, top: 36, width: 21, height: 17 },
  },
  {
    id: "desafio-semanal",
    label: "Desafio",
    line: "O troféu da semana está aqui.",
    box: { left: 19.2, top: 31, width: 10, height: 30 },
    mobile: { left: 82, top: 37.5, width: 17, height: 15.5 },
    highSign: true,
  },
  {
    id: "simulado",
    label: "Simulado",
    line: "Vamos treinar para a prova?",
    box: { left: 30.2, top: 31, width: 11, height: 30 },
    mobile: { left: 23, top: 38, width: 14, height: 15 },
    highSign: true,
  },
  {
    id: "biblioteca",
    label: "Biblioteca",
    line: "Tem material novo nas estantes?",
    box: { left: 42, top: 10, width: 19.5, height: 51 },
    mobile: { left: 37, top: 30, width: 26, height: 23 },
  },
  {
    id: "mentor",
    label: "Mentor",
    line: "A coruja sabe por onde ir.",
    box: { left: 62.6, top: 8, width: 9.8, height: 53 },
    mobile: { left: 63, top: 34, width: 10.5, height: 19 },
    highSign: true,
  },
  {
    id: "flashcards",
    label: "Flashcards",
    line: "Hora de refrescar a memória.",
    box: { left: 73.4, top: 30, width: 13.2, height: 31 },
    mobile: { left: 73, top: 41, width: 13, height: 12 },
  },
  {
    id: "noticias",
    label: "Notícias",
    line: "Chegou carta da AWS!",
    box: { left: 87.8, top: 27, width: 12, height: 34 },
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
  studyPaused?: boolean;
}): NextStep[] {
  const { quizAvailable, flashcardsDue, streak, enabled, highlighted, studyPaused = false } = state;
  const steps = new Map<string, string>();
  const add = (id: string, reason: string) => {
    if (enabled.includes(id) && !steps.has(id)) steps.set(id, reason);
  };

  if (quizAvailable)
    steps.set("quiz-diario", "Responda antes da meia-noite para ganhar o XP de hoje.");
  if (studyPaused)
    return [...steps]
      .slice(0, 1)
      .map(([id, reason]) => ({ id, reason, title: MODES.get(id)?.title ?? id }));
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
