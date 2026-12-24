import type { LandingAchievement, LandingFeature } from "../services/landing-api";
import type { Locale } from "./index";

type Translation = readonly [
  english: string,
  englishDescription: string,
  spanish: string,
  spanishDescription: string,
];
const features: Record<string, Translation> = {
  simulado: [
    "Practice exams",
    "Take timed exams for your AWS certification and review your answers.",
    "Simulacros",
    "Haz exámenes cronometrados para tu certificación de AWS y revisa tus respuestas.",
  ],
  lab: [
    "Themed labs",
    "Paste an AWS lab and choose a theme to turn the steps into a mission.",
    "Laboratorios temáticos",
    "Pega un laboratorio de AWS y elige un tema para convertir sus pasos en una misión.",
  ],
  kc: [
    "Knowledge Check",
    "Choose AWS services and answer focused questions to check your knowledge.",
    "Prueba de conocimientos",
    "Elige servicios de AWS y responde preguntas específicas para comprobar tus conocimientos.",
  ],
  trilhas: [
    "Learning paths",
    "Follow guided steps to master an AWS topic.",
    "Rutas de aprendizaje",
    "Sigue pasos guiados para dominar un tema de AWS.",
  ],
  biblioteca: [
    "Library",
    "Explore curated articles, infographics and other AWS study materials.",
    "Biblioteca",
    "Explora artículos, infografías y otros materiales seleccionados para estudiar AWS.",
  ],
  sprint: [
    "Sprint",
    "Keep up your pace with 3-, 5- or 10-minute question sessions.",
    "Sprint",
    "Mantén el ritmo con sesiones de preguntas de 3, 5 o 10 minutos.",
  ],
  arena: [
    "Arena",
    "Face AWS bosses and deal damage with every correct answer.",
    "Arena",
    "Enfréntate a jefes de AWS y haz daño con cada respuesta correcta.",
  ],
  "desafio-semanal": [
    "Weekly challenge",
    "Answer the same questions as the community to earn extra XP.",
    "Desafío semanal",
    "Responde las mismas preguntas que la comunidad y gana XP extra.",
  ],
  leaderboard: [
    "Leaderboard",
    "See who has earned the most XP on the live leaderboard.",
    "Clasificación",
    "Mira quién ha ganado más XP en la clasificación en tiempo real.",
  ],
  jornada: [
    "Hero’s Journey",
    "Unlock practice exams on the way to certification, from beginner to the final boss.",
    "Viaje del héroe",
    "Desbloquea simulacros hasta la certificación, del nivel inicial al jefe final.",
  ],
  revisao: [
    "Review",
    "Practice the AWS services you found hardest in practice exams.",
    "Repaso",
    "Practica los servicios de AWS que más te costaron en los simulacros.",
  ],
  flashcards: [
    "Flashcards",
    "Remember AWS concepts with spaced repetition.",
    "Tarjetas de estudio",
    "Memoriza conceptos de AWS con repetición espaciada.",
  ],
  mentor: [
    "AI Mentor",
    "Ask AWS questions and get study suggestions based on your history.",
    "Mentor IA",
    "Resuelve dudas de AWS y recibe sugerencias de estudio según tu historial.",
  ],
  "quiz-diario": [
    "Daily quiz",
    "Unlock five-question quizzes with a certification badge and earn XP as you practice.",
    "Cuestionario diario",
    "Desbloquea cuestionarios de cinco preguntas con una insignia de certificación y gana XP al practicar.",
  ],
  achievements: [
    "Achievements",
    "Unlock achievements by meeting study goals and share your milestones.",
    "Logros",
    "Desbloquea logros al cumplir metas de estudio y comparte tus hitos.",
  ],
  noticias: [
    "News",
    "Read news from the AWS blog and posts from the dev.to community.",
    "Noticias",
    "Lee noticias del blog de AWS y artículos de la comunidad dev.to.",
  ],
  changelog: [
    "Changelog",
    "Read updates and fixes for each version in the app.",
    "Registro de cambios",
    "Consulta novedades y correcciones de cada versión en la app.",
  ],
  players: [
    "Player profiles",
    "Find players on the leaderboard and explore their levels, badges and achievements.",
    "Perfiles de jugadores",
    "Encuentra jugadores en la clasificación y explora sus niveles, insignias y logros.",
  ],
};

const achievements: Record<string, Translation> = {
  first_lab: [
    "First Step",
    "Finish your first lab.",
    "Primer Paso",
    "Completa tu primer laboratorio.",
  ],
  lab_master_10: [
    "Lab Master",
    "Finish 10 labs.",
    "Maestro de Laboratorios",
    "Completa 10 laboratorios.",
  ],
  lab_master_25: [
    "Lab Veteran",
    "Finish 25 labs.",
    "Veterano de Laboratorios",
    "Completa 25 laboratorios.",
  ],
  perfect_kc: [
    "Perfect Specialist",
    "Score 100% on a Knowledge Check.",
    "Especialista Perfecto",
    "Consigue un 100% en una prueba de conocimientos.",
  ],
  simulado_aprovado: [
    "Exam Candidate",
    "Score at least 70% on a practice exam.",
    "Candidato Real",
    "Consigue al menos un 70% en un simulacro.",
  ],
  simulado_veterano_5: [
    "Exam Veteran",
    "Finish 5 practice exams.",
    "Veterano de Simulacros",
    "Completa 5 simulacros.",
  ],
  knowledge_hunter_10: [
    "Knowledge Hunter",
    "Finish 10 Knowledge Checks.",
    "Cazador de Conocimiento",
    "Completa 10 pruebas de conocimientos.",
  ],
  xp_500: [
    "500 XP Collector",
    "Earn 500 total XP.",
    "Coleccionista de 500 XP",
    "Consigue 500 XP en total.",
  ],
  xp_2000: [
    "2,000 XP Collector",
    "Earn 2,000 total XP.",
    "Coleccionista de 2000 XP",
    "Consigue 2000 XP en total.",
  ],
  streak_3_days: [
    "Steady Pace",
    "Study for 3 days in a row.",
    "Ritmo Constante",
    "Estudia 3 días seguidos.",
  ],
  consistency_20_sessions: [
    "Steady Focus",
    "Finish 20 study sessions across labs, Knowledge Checks or practice exams.",
    "Enfoque Constante",
    "Completa 20 sesiones de estudio entre laboratorios, pruebas o simulacros.",
  ],
  aws_legend: [
    "AWS Legend",
    "Earn 5,000 XP and pass 5 practice exams.",
    "Leyenda de AWS",
    "Consigue 5000 XP y aprueba 5 simulacros.",
  ],
  first_real_cert: [
    "Certified",
    "Register your first AWS certification.",
    "Certificado",
    "Registra tu primera certificación de AWS.",
  ],
  weekly_champion: [
    "Weekly Champion",
    "Finish first in the weekly challenge.",
    "Campeón Semanal",
    "Termina en primer lugar en el desafío semanal.",
  ],
};

export function localizeFeature(item: LandingFeature, lang: Locale) {
  const match = lang !== "pt-BR" && Object.hasOwn(features, item.key) && features[item.key];
  const start = lang === "es" ? 2 : 0;
  return match ? { ...item, title: match[start], description: match[start + 1] } : item;
}

export function localizeAchievement(item: LandingAchievement, lang: Locale) {
  const code = item.code.toLowerCase();
  const match = lang !== "pt-BR" && Object.hasOwn(achievements, code) && achievements[code];
  const start = lang === "es" ? 2 : 0;
  return match ? { ...item, name: match[start], description: match[start + 1] } : item;
}

export function levelName(name: string, lang: Locale) {
  const names: Record<string, readonly [string, string]> = {
    Recruta: ["Recruit", "Recluta"],
    Cadete: ["Cadet", "Cadete"],
    Explorador: ["Explorer", "Explorador"],
    Especialista: ["Specialist", "Especialista"],
    "Guardião AWS": ["AWS Guardian", "Guardián de AWS"],
    Lendário: ["Legend", "Leyenda"],
  };
  return lang !== "pt-BR" && Object.hasOwn(names, name) ? names[name][lang === "en" ? 0 : 1] : name;
}
