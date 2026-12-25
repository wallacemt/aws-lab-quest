export type GameMode = {
  id: string;
  title: string;
  description: string;
  cta: string;
};

export const STUDY_MODES: GameMode[] = [
  {
    id: "simulado",
    title: "Modo Simulado",
    description: "Simulação de prova com 90 minutos e bloqueio de outras ações.",
    cta: "Iniciar Simulado",
  },
  {
    id: "lab",
    title: "Modo Lab",
    description: "Gere uma quest hands-on a partir de um lab real da AWS.",
    cta: "Jogar Lab",
  },
  {
    id: "kc",
    title: "Modo KC",
    description: "Knowledge Check com auditoria de respostas para fixar conceitos.",
    cta: "Abrir KC",
  },
  {
    id: "revisao",
    title: "Modo Revisão",
    description: "Revisão guiada por lacunas de conhecimento.",
    cta: "Abrir Revisão",
  },
];

export const RETENTION_MODES: GameMode[] = [
  {
    id: "flashcards",
    title: "Flashcards",
    description: "Revisão espaçada com SM-2. Mantenha o conhecimento ativo no longo prazo.",
    cta: "Revisar Cards",
  },
  {
    id: "sprint",
    title: "Sprint Mode",
    description: "Sessões ultrarrápidas de 3 a 10 questões para manter o ritmo diário.",
    cta: "Iniciar Sprint",
  },
];

export const ADVENTURE_MODES: GameMode[] = [
  {
    id: "arena",
    title: "Arena de Batalha",
    description: "Enfrente bosses respondendo questões e reduza o HP do inimigo.",
    cta: "Entrar na Arena",
  },
  {
    id: "trilhas",
    title: "Trilhas",
    description: "Percursos de aprendizagem por serviço AWS, estágio a estágio.",
    cta: "Ver Trilhas",
  },
  {
    id: "desafio-semanal",
    title: "Desafio Semanal",
    description: "Responda o desafio da semana e dispute o ranking com todos os usuários.",
    cta: "Encarar Desafio",
  },
];

export const TOOLS_MODES: GameMode[] = [
  {
    id: "biblioteca",
    title: "Biblioteca",
    description: "Acesse materiais de estudo, PDFs e artigos selecionados pelos instrutores.",
    cta: "Abrir Biblioteca",
  },
  {
    id: "mentor",
    title: "Mentor IA",
    description:
      "Receba orientação personalizada do Mestre AWS baseada nas suas lacunas de conhecimento.",
    cta: "Consultar Mentor",
  },
  {
    id: "noticias",
    title: "Notícias AWS",
    description: "Fique por dentro das últimas novidades, lançamentos e atualizações da AWS.",
    cta: "Ver Notícias",
  },
];

export const ALL_APP_MODES: GameMode[] = [
  ...STUDY_MODES,
  ...RETENTION_MODES,
  ...ADVENTURE_MODES,
  ...TOOLS_MODES,
];

// Section label per app id — used by admin UI to group context
export const APP_SECTION_LABEL: Record<string, string> = {
  simulado: "Estudo",
  lab: "Estudo",
  kc: "Estudo",
  revisao: "Estudo",
  flashcards: "Retenção",
  sprint: "Retenção",
  arena: "Aventura",
  trilhas: "Aventura",
  "desafio-semanal": "Aventura",
  biblioteca: "Ferramentas",
  mentor: "Ferramentas",
  noticias: "Ferramentas",
};
