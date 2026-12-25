import type { AppEntry, HomeConfig } from "@/app/api/admin/home-config/route";
import type { DailyQuizStatus } from "@/features/daily-quiz/services/daily-quiz-api";

const TIMEOUT_MS = 8000;

/** `failed` separa "não deu para saber" de "não há nada". Sem acesso (401 e 403) não é falha: o visitante só não tem o dado. */
type Result<T> = { data: T | null; failed: boolean };

async function getJson<T>(url: string): Promise<Result<T>> {
  try {
    const response = await fetch(url, {
      credentials: "include",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return { data: (await response.json()) as T, failed: false };
    return { data: null, failed: response.status !== 401 && response.status !== 403 };
  } catch {
    return { data: null, failed: true };
  }
}

export async function fetchHomeApps(): Promise<AppEntry[] | null> {
  const { data } = await getJson<HomeConfig>("/api/admin/home-config");
  return data?.apps ?? null;
}

export async function fetchJornadaCount(): Promise<number> {
  const { data } = await getJson<{ totalCount?: number }>("/api/study/jornada?count=true");
  return data?.totalCount ?? 0;
}

export type Today = {
  /** "hidden" sem badge de certificação (regra do servidor) ou sem quiz publicado no dia. */
  quiz: "hidden" | "available" | "done";
  flashcardsDue: number;
  streak: { streakDays: number; studiedToday: boolean } | null;
  /** Há um desafio semanal aberto. */
  weeklyChallenge: boolean;
  /** Alguma consulta falhou. O campo dela fica com o valor anterior, se houver. */
  failed: boolean;
};

function quizState(status: DailyQuizStatus | null): Today["quiz"] {
  if (!status || status.locked) return "hidden";
  if (status.completed) return "done";
  return status.quiz ? "available" : "hidden";
}

export async function fetchToday(previous: Today | null): Promise<Today> {
  const [quiz, flashcards, streak, weekly] = await Promise.all([
    getJson<DailyQuizStatus>("/api/daily-quiz"),
    getJson<{ dueTotal?: number }>("/api/retention/flashcards"),
    getJson<NonNullable<Today["streak"]>>("/api/study/streak"),
    getJson<{ challenge?: unknown }>("/api/weekly-challenge"),
  ]);
  return {
    quiz: quiz.failed && previous ? previous.quiz : quizState(quiz.data),
    flashcardsDue:
      flashcards.failed && previous ? previous.flashcardsDue : (flashcards.data?.dueTotal ?? 0),
    streak: streak.failed && previous ? previous.streak : streak.data,
    weeklyChallenge:
      weekly.failed && previous ? previous.weeklyChallenge : Boolean(weekly.data?.challenge),
    failed: quiz.failed || flashcards.failed || streak.failed || weekly.failed,
  };
}
