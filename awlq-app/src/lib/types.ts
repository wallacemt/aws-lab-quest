import type { QuestionHighlight } from "@/lib/question-highlights";

export type Task = {
  id: number;
  title: string;
  mission: string;
  service: string;
  analogy: string;
  steps: string[];
  difficulty?: TaskDifficulty;
  completed?: boolean;
};

export type TaskDifficulty = "easy" | "medium" | "hard" | "nightmare";

export type LevelTone = "base" | "base-mid" | "mid" | "mid-top" | "top" | "legendary";

export type Level = {
  name: "Recruta" | "Cadete" | "Explorador" | "Especialista" | "Guardião AWS" | "Lendário";
  min: number;
  max: number;
  next: string;
  tone: LevelTone;
  number: number;
};

export type UserProfile = {
  name: string;
  certification: string;
  certificationPresetCode: string;
  favoriteTheme: string;
  username: string;
  totalXp?: number;
  role?: string;
  themePreset?: string | null;
  customColors?: Record<string, string> | null;
  studyPauseAt?: string | null;
};

export type CertificationPreset = {
  id: string;
  code: string;
  name: string;
  description: string;
  examMinutes: number;
  active: boolean;
  displayOrder: number;
  badgeImageUrl?: string | null;
};

export type QuestionOption = "A" | "B" | "C" | "D" | "E";
export type StudyQuestionType = "single" | "multi";
export type StudyAnswerValue = QuestionOption | QuestionOption[];

export type QuestionOptionMapping = {
  displayToOriginal: Partial<Record<QuestionOption, QuestionOption>>;
  originalToDisplay: Partial<Record<QuestionOption, QuestionOption>>;
};

export type StudyQuestion = {
  id: string;
  statement: string;
  certificationCode: string;
  topic: string;
  difficulty: TaskDifficulty;
  questionType: StudyQuestionType;
  options: Record<QuestionOption, string>;
  correctOption: QuestionOption;
  correctOptions: QuestionOption[];
  explanations: Partial<Record<QuestionOption, string>>;
  optionMapping?: QuestionOptionMapping;
};

export type SimulatedExamSession = {
  id: string;
  startedAt: string;
  endsAt: string;
  certificationCode: string;
  locked: boolean;
  timerMode?: "COUNTDOWN_LOCK" | "COUNTUP_FREE" | "NONE";
  examStyle?: "EXAM" | "EXPLAIN_EACH";
  submittedAt?: string;
  pausedAt?: string;
  pausedRemainingSeconds?: number;
};

export type SimuladoDraft = {
  sessionId: string;
  packId: string | null;
  packName: string | null;
  questions: StudyQuestion[];
  answers: Record<string, StudyAnswerValue | undefined>;
  currentIndex: number;
  markedForReview: string[];
  /** Ausente em rascunhos salvos antes dos destaques. */
  highlights?: Record<string, QuestionHighlight[]>;
};

export type ActiveQuest = {
  title: string;
  theme: string;
  sourceLabText?: string;
  tasks: Task[];
  xp: number;
  startedAt: string;
  completed: boolean;
};

export type QuestHistoryItem = {
  id: string;
  title: string;
  theme: string;
  xp: number;
  tasksCount: number;
  completedAt: string;
  certification: string;
  userName: string;
  sourceLabText?: string | null;
  taskSnapshot?: Task[];
};

export type GenerateQuestInput = {
  theme: string;
  labText: string;
};
