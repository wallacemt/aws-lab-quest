import type { LabDifficulty } from "@prisma/client";
import { getTaskXpByDifficulty } from "@/lib/levels";

/** Famílias de prova, sem versão, para o lab não envelhecer quando a AWS troca o código. */
export const LAB_CERTIFICATIONS = {
  CLF: "Cloud Practitioner",
  AIF: "AI Practitioner",
  SAA: "Solutions Architect Associate",
  DVA: "Developer Associate",
  SOA: "CloudOps Engineer Associate",
  DEA: "Data Engineer Associate",
  MLA: "Machine Learning Engineer Associate",
  SAP: "Solutions Architect Professional",
  DOP: "DevOps Engineer Professional",
  AIP: "Generative AI Developer Professional",
  SCS: "Security Specialty",
  ANS: "Advanced Networking Specialty",
} as const;

export type LabCertification = keyof typeof LAB_CERTIFICATIONS;

export const LAB_DIFFICULTY_LABEL: Record<LabDifficulty, string> = {
  easy: "Fácil",
  medium: "Médio",
  hard: "Difícil",
};

/** Lab do orçamento: até concluí-lo, os outros ficam bloqueados, para a conta não gastar sem aviso. */
export const REQUIRED_LAB_SLUG = "alerta-de-gastos-e-menor-privilegio";

/** XP base do lab: o de uma tarefa da mesma dificuldade por etapa, limpeza incluída. */
export function getLabXp(difficulty: LabDifficulty, stepCount: number): number {
  return getTaskXpByDifficulty(difficulty) * stepCount;
}

/** "SAP-C02" → "SAP". */
export function getCertificationFamily(code: string | null | undefined): string {
  return code?.split("-")[0].trim().toUpperCase() ?? "";
}

export function formatLabDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
}

export type LabCardData = {
  slug: string;
  required: boolean;
  locked: boolean;
  title: string;
  summary: string;
  difficulty: LabDifficulty;
  estimatedMinutes: number;
  estimatedCost: string;
  certifications: string[];
  services: string[];
  stepCount: number;
  doneCount: number;
  completed: boolean;
};
