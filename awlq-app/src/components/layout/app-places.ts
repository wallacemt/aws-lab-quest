import { PLACE_NAMES } from "@/features/utils/home-places";

/** Nome curto de cada tela no cabeçalho, pelo primeiro trecho da rota. */
const SCREEN_NAMES: Record<string, string> = {
  simulado: "Simulado",
  lab: "Labs",
  quest: "Quest",
  kc: "Knowledge Check",
  revisao: "Revisão",
  flashcards: "Flashcards",
  sprint: "Sprint",
  arena: "Arena",
  trilhas: "Trilhas",
  "desafio-semanal": "Desafio semanal",
  biblioteca: "Biblioteca",
  mentor: "Mentor",
  noticias: "Notícias",
  "quiz-diario": "Quiz diário",
  jornada: "Jornada do Herói",
  achievements: "Conquistas",
  history: "Histórico",
  leaderboard: "Ranking",
  players: "Jogador",
  profile: "Perfil",
  "minha-conta": "Privacidade",
  avaliar: "Avaliar",
  changelog: "Novidades",
  help: "Ajuda",
};

/** Telas cujo "voltar" não é a raiz do próprio trecho nem a home. */
const PARENTS: [prefix: string, parent: string][] = [
  ["/simulado/historico/", "history"],
  ["/players/", "leaderboard"],
  ["/minha-conta/", "profile"],
  ["/quest", "lab"],
];

/** Subtelas com nome próprio, para o título não repetir o do botão "voltar". */
const SUBSCREEN_NAMES: Record<string, string> = {
  "/simulado/configurar": "Configurar",
  "/lab/colar": "Colar um lab",
};

export type AppPlace = {
  id: string;
  title: string;
  /** Para onde o botão "voltar" leva. */
  back: { href: string; label: string };
  /** Nome do lugar na cidade. Só os modos têm um, e a arte deles é /town/modes/<id>.webp. */
  place?: string;
};

/** Lugar da rota atual, ou `null` na home, que é a própria cidade. */
export function getAppPlace(pathname: string | null): AppPlace | null {
  const [segment, ...rest] = (pathname ?? "").split("/").filter(Boolean);
  if (!segment || segment === "home") return null;

  const parent =
    PARENTS.find(([prefix]) => pathname!.startsWith(prefix))?.[1] ??
    (rest.length > 0 ? segment : null);
  const id = segment === "quest" ? "lab" : segment;
  return {
    id,
    title: SUBSCREEN_NAMES[pathname!] ?? SCREEN_NAMES[segment] ?? "Lab Quest",
    back: parent
      ? { href: `/${parent}`, label: SCREEN_NAMES[parent] ?? "Voltar" }
      : { href: "/home", label: "Início" },
    place: PLACE_NAMES[id],
  };
}
