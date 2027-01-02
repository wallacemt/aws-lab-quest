/** Id de modo -> nome de arquivo noturno em public/town/modes (sem extensão). */
export const NIGHT_MODE_ART: Readonly<Record<string, string>> = {
  arena: "arena",
  biblioteca: "biblioteca",
  "desafio-semanal": "desafio-semanal",
  flashcards: "flashcards",
  jornada: "jornada",
  kc: "kc",
  lab: "lab",
  mentor: "mentor",
  noticias: "noticias",
  "quiz-diario": "quiz-diario",
  revisao: "revisao",
  simulado: "simulado",
  sprint: "sprint",
  trilhas: "trilhas",
  quest: "lab",
};

export function getNightModeArt(placeId: string): string | null {
  return NIGHT_MODE_ART[placeId] ? `${NIGHT_MODE_ART[placeId]}-night.webp` : null;
}
