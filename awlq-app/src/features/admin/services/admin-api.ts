import {
  AdminApiError,
  AdminMetricsPayload,
  AdminMetricsQuestions,
  AdminMetricsUsers,
  AdminMetricsEngagement,
  BehavioralEmailStatus,
  AdminQuestionsListParams,
  AdminQuestionListItem,
  AdminQuestionReportListItem,
  AdminQuestionReportListParams,
  AdminQuestionReportUpdatePayload,
  AdminQuestionReportUpdateResult,
  AdminQuestionsBatchPayload,
  AdminQuestionsBatchResult,
  AdminQuestionsFillMissingPayload,
  AdminQuestionsFillMissingResult,
  AdminQuestionsFillMissingStats,
  AdminQuestionUpdatePayload,
  AdminUploadSignedUrlPayload,
  AdminUploadQuestionsPayload,
  AdminUploadsListParams,
  AdminUploadsPayload,
  AdminStatus,
  AdminEmailSendPayload,
  AdminScheduledEmailItem,
  AdminEmailTemplateCreatePayload,
  AdminEmailTemplateItem,
  AdminEmailTemplateUpdatePayload,
  AdminUserUpdatePayload,
  AdminUsersListParams,
  AdminUserListItem,
  AdminQuestionsStats,
  AdminThemeListItem,
  AdminThemesListParams,
  AdminCertificationListItem,
  AdminCertificationDetail,
  AdminCertificationUpdatePayload,
  AdminCertificationCreatePayload,
  PaginatedResult,
} from "@/features/admin/types";

export async function getAdminStatus(): Promise<AdminStatus> {
  const response = await fetch("/api/admin/status", {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    let message = "Nao foi possivel validar acesso admin.";

    try {
      const payload = (await response.json()) as AdminApiError;
      if (payload?.error) {
        message = payload.error;
      }
    } catch {
      // Keep fallback message for non-JSON responses.
    }

    throw new Error(message);
  }

  return (await response.json()) as AdminStatus;
}

function toQueryString(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value == null || value === "") {
      continue;
    }

    query.set(key, String(value));
  }

  return query.toString();
}

export type AdminUserDetailPayload = {
  user: AdminUserListItem & { labsCompleted: number; studySessions: number };
  totalXp: number;
  currentLevel: { number: number; name: string; min: number; max: number; next: string; tone: string };
  avgScore: number;
  certBreakdown: { code: string; sessions: number; avgScore: number }[];
  weakAreas: {
    id: string; sessionType: string; title: string; certificationCode: string | null;
    gainedXp: number; scorePercent: number; correctAnswers: number; totalQuestions: number;
    durationSeconds: number | null; completedAt: string; packName: string | null; packArtworkUrl: string | null;
    answersSnapshot?: import("@/features/study/services").StudyAnswerSnapshotPayload[];
  }[];
  strongAreas: AdminUserDetailPayload["weakAreas"];
  recentSessions: AdminUserDetailPayload["weakAreas"];
  recentLabs: {
    id: string; title: string; theme: string; xp: number; tasksCount: number;
    completedAt: string; certification: string; userName: string;
    sourceLabText?: string | null; taskSnapshot?: unknown;
  }[];
  achievements: { total: number; unlockedCount: number; items: unknown[] };
};

export async function fetchAdminUserDetail(userId: string): Promise<AdminUserDetailPayload> {
  const response = await fetch(`/api/admin/users/${userId}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar detalhes do usuario.");
  }

  return (await response.json()) as AdminUserDetailPayload;
}

export async function listAdminUsers(input: AdminUsersListParams): Promise<PaginatedResult<AdminUserListItem>> {
  const qs = toQueryString(input);
  const response = await fetch(`/api/admin/users?${qs}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar usuarios.");
  }

  return (await response.json()) as PaginatedResult<AdminUserListItem>;
}

export async function listAdminThemes(input: AdminThemesListParams): Promise<PaginatedResult<AdminThemeListItem>> {
  const qs = toQueryString(input);
  const response = await fetch(`/api/admin/themes?${qs}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar temas.");
  }

  return (await response.json()) as PaginatedResult<AdminThemeListItem>;
}

export async function setAdminThemePublic(themeId: string, isPublic: boolean): Promise<AdminThemeListItem> {
  const response = await fetch(`/api/admin/themes/${themeId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    credentials: "include",
    body: JSON.stringify({ isPublic }),
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel atualizar o tema.");
  }

  const data = (await response.json()) as { theme: AdminThemeListItem };
  return data.theme;
}

export async function deleteAdminTheme(themeId: string): Promise<void> {
  const response = await fetch(`/api/admin/themes/${themeId}`, {
    method: "DELETE",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel excluir o tema.");
  }
}

export async function listAdminCertifications(): Promise<{ items: AdminCertificationListItem[] }> {
  const response = await fetch("/api/admin/certifications", {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar certificacoes.");
  }

  return (await response.json()) as { items: AdminCertificationListItem[] };
}

export async function fetchAdminCertificationDetail(certificationId: string): Promise<AdminCertificationDetail> {
  const response = await fetch(`/api/admin/certifications/${certificationId}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar a certificacao.");
  }

  return (await response.json()) as AdminCertificationDetail;
}

export async function updateAdminCertification(
  certificationId: string,
  payload: AdminCertificationUpdatePayload,
): Promise<void> {
  const response = await fetch(`/api/admin/certifications/${certificationId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    credentials: "include",
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(data.error ?? "Nao foi possivel atualizar a certificacao.");
  }
}

export async function createAdminCertification(payload: AdminCertificationCreatePayload): Promise<{ certification: AdminCertificationListItem }> {
  const response = await fetch("/api/admin/certifications", { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", credentials: "include", body: JSON.stringify(payload) });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(data.error ?? "Nao foi possivel criar a certificacao.");
  }
  return (await response.json()) as { certification: AdminCertificationListItem };
}

export type ExamGuideUploadResult = {
  fileName: string;
  characters: number;
  preview: string;
  message: string;
};

export type ExamGuideUploadConflict = {
  certificationCode: string;
  certificationName: string;
  updatedAt: string;
};

/** Wraps POST /api/admin/pdf/exam-guide. Throws with `.conflict` attached on a 409 (guide already exists). */
export async function uploadExamGuide(input: {
  certificationCode: string;
  file?: File;
  manualText?: string;
  overwriteConfirmed?: boolean;
}): Promise<ExamGuideUploadResult> {
  const formData = new FormData();
  formData.set("certificationCode", input.certificationCode);
  if (input.file) formData.set("file", input.file);
  if (input.manualText) formData.set("manualText", input.manualText);
  if (input.overwriteConfirmed) formData.set("overwriteConfirmed", "true");

  const response = await fetch("/api/admin/pdf/exam-guide", {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  const data = (await response.json()) as
    | ExamGuideUploadResult
    | { error: string; conflict?: ExamGuideUploadConflict };

  if (!response.ok || "error" in data) {
    const message = "error" in data ? data.error : "Falha ao salvar o Exam Guide.";
    const error = new Error(message) as Error & { conflict?: ExamGuideUploadConflict };
    if ("conflict" in data) error.conflict = data.conflict;
    throw error;
  }

  return data;
}

export async function approveAdminUser(userId: string): Promise<void> {
  const response = await fetch(`/api/admin/users/${userId}/approve`, {
    method: "POST",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel aprovar usuario.");
  }
}

export async function rejectAdminUser(userId: string, reason?: string): Promise<void> {
  const response = await fetch(`/api/admin/users/${userId}/reject`, {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel recusar usuario.");
  }
}

export async function updateAdminUser(userId: string, payload: AdminUserUpdatePayload): Promise<void> {
  const response = await fetch(`/api/admin/users/${userId}`, {
    method: "PATCH",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel atualizar usuario.");
  }
}

export async function setAdminUserPassword(userId: string, password: string): Promise<void> {
  const response = await fetch(`/api/admin/users/${userId}/set-password`, {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Nao foi possivel definir a senha.");
  }
}

export async function deactivateAdminUser(userId: string): Promise<void> {
  const response = await fetch(`/api/admin/users/${userId}`, {
    method: "DELETE",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel desativar usuario.");
  }
}

export async function sendDailyPracticeInvite(userIds?: string[]): Promise<{ sent: number }> {
  const response = await fetch("/api/admin/users/engagement-invite", {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userIds }),
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel enviar convites de pratica diaria.");
  }

  return (await response.json()) as { sent: number };
}

export async function listAdminEmailTemplates(): Promise<AdminEmailTemplateItem[]> {
  const response = await fetch("/api/admin/email/templates", {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar templates de email.");
  }

  const payload = (await response.json()) as { templates: AdminEmailTemplateItem[] };
  return payload.templates;
}

export async function createAdminEmailTemplate(
  input: AdminEmailTemplateCreatePayload,
): Promise<AdminEmailTemplateItem> {
  const response = await fetch("/api/admin/email/templates", {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(payload.error ?? "Nao foi possivel criar template.");
  }

  const payload = (await response.json()) as { template: AdminEmailTemplateItem };
  return payload.template;
}

export async function updateAdminEmailTemplate(
  templateId: string,
  input: AdminEmailTemplateUpdatePayload,
): Promise<AdminEmailTemplateItem> {
  const response = await fetch(`/api/admin/email/templates/${templateId}`, {
    method: "PATCH",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(payload.error ?? "Nao foi possivel atualizar template.");
  }

  const payload = (await response.json()) as { template: AdminEmailTemplateItem };
  return payload.template;
}

export async function deleteAdminEmailTemplate(templateId: string): Promise<void> {
  const response = await fetch(`/api/admin/email/templates/${templateId}`, {
    method: "DELETE",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(payload.error ?? "Nao foi possivel remover template.");
  }
}

export async function sendAdminEmailTemplate(
  input: AdminEmailSendPayload,
): Promise<{ sent: number; failed: number; scheduledFor: string | null }> {
  const response = await fetch("/api/admin/email/send", {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(payload.error ?? "Nao foi possivel enviar email.");
  }

  return (await response.json()) as { sent: number; failed: number; scheduledFor: string | null };
}

export async function listScheduledAdminEmails(): Promise<AdminScheduledEmailItem[]> {
  const response = await fetch("/api/admin/email/scheduled", {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar os envios agendados.");
  }

  const payload = (await response.json()) as { scheduled: AdminScheduledEmailItem[] };
  return payload.scheduled;
}

export async function cancelScheduledAdminEmail(triggerId: string): Promise<void> {
  const response = await fetch(`/api/admin/email/scheduled/${triggerId}`, {
    method: "DELETE",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(payload.error ?? "Nao foi possivel cancelar o envio agendado.");
  }
}

export async function listAdminQuestions(
  input: AdminQuestionsListParams,
): Promise<PaginatedResult<AdminQuestionListItem>> {
  const qs = toQueryString(input);
  const response = await fetch(`/api/admin/questions?${qs}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar questoes.");
  }

  return (await response.json()) as PaginatedResult<AdminQuestionListItem>;
}

export async function getAdminQuestionsStats(params: {
  from: string;
  to: string;
  certificationCode?: string;
}): Promise<AdminQuestionsStats> {
  const qs = toQueryString({ ...params });
  const response = await fetch(`/api/admin/questions/stats?${qs}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Nao foi possivel carregar estatisticas.");
  }
  return (await response.json()) as AdminQuestionsStats;
}

export async function getAdminQuestion(questionId: string): Promise<AdminQuestionListItem> {
  const response = await fetch(`/api/admin/questions/${questionId}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(errorPayload.error ?? "Nao foi possivel carregar questao.");
  }

  const data = (await response.json()) as { question: AdminQuestionListItem };
  return data.question;
}

export async function updateAdminQuestion(
  questionId: string,
  payload: AdminQuestionUpdatePayload,
): Promise<AdminQuestionListItem> {
  const response = await fetch(`/api/admin/questions/${questionId}`, {
    method: "PATCH",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(errorPayload.error ?? "Nao foi possivel atualizar questao.");
  }

  const data = (await response.json()) as { question: AdminQuestionListItem };
  return data.question;
}

export async function listAdminQuestionReports(
  questionId: string,
  input: AdminQuestionReportListParams,
): Promise<PaginatedResult<AdminQuestionReportListItem>> {
  const qs = toQueryString(input);
  const response = await fetch(`/api/admin/questions/${questionId}/reports?${qs}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(errorPayload.error ?? "Nao foi possivel carregar denuncias da questao.");
  }

  return (await response.json()) as PaginatedResult<AdminQuestionReportListItem>;
}

export async function updateAdminQuestionReportStatus(
  questionId: string,
  reportId: string,
  payload: AdminQuestionReportUpdatePayload,
): Promise<AdminQuestionReportUpdateResult> {
  const response = await fetch(`/api/admin/questions/${questionId}/reports/${reportId}`, {
    method: "PATCH",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(errorPayload.error ?? "Nao foi possivel atualizar status da denuncia.");
  }

  return (await response.json()) as AdminQuestionReportUpdateResult;
}

export async function deleteAdminQuestion(questionId: string): Promise<void> {
  const response = await fetch(`/api/admin/questions/${questionId}`, {
    method: "DELETE",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(errorPayload.error ?? "Nao foi possivel remover questao.");
  }
}

export async function batchAdminQuestions(payload: AdminQuestionsBatchPayload): Promise<AdminQuestionsBatchResult> {
  const response = await fetch("/api/admin/questions/batch", {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(errorPayload.error ?? "Nao foi possivel executar acao em lote.");
  }

  return (await response.json()) as AdminQuestionsBatchResult;
}

export async function fillAdminQuestionsMissingWithAI(
  payload: AdminQuestionsFillMissingPayload = {},
): Promise<AdminQuestionsFillMissingResult> {
  const response = await fetch("/api/admin/questions/fill-missing", {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(errorPayload.error ?? "Nao foi possivel preencher dados faltantes com IA.");
  }

  return (await response.json()) as AdminQuestionsFillMissingResult;
}

export async function getAdminQuestionsFillMissingStats(
  listParams?: { page: number; pageSize: number },
): Promise<AdminQuestionsFillMissingStats> {
  const qs = listParams
    ? `?list=true&page=${listParams.page}&pageSize=${listParams.pageSize}`
    : "";
  const response = await fetch(`/api/admin/questions/fill-missing${qs}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(errorPayload.error ?? "Nao foi possivel carregar resumo de pendencias para IA.");
  }

  return (await response.json()) as AdminQuestionsFillMissingStats;
}

export async function getAdminMetrics(days = 30): Promise<AdminMetricsPayload> {
  const response = await fetch(`/api/admin/metrics?days=${days}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar metricas do dashboard.");
  }

  return (await response.json()) as AdminMetricsPayload;
}

export async function listAdminUploads(input: AdminUploadsListParams): Promise<AdminUploadsPayload> {
  const qs = toQueryString(input);
  const response = await fetch(`/api/admin/uploads?${qs}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar historico de uploads.");
  }

  return (await response.json()) as AdminUploadsPayload;
}

export async function getAdminUploadSignedUrl(fileId: string, ttlSeconds = 180): Promise<AdminUploadSignedUrlPayload> {
  const response = await fetch(`/api/admin/uploads/${fileId}/signed-url?ttl=${ttlSeconds}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    let message = "Nao foi possivel gerar link seguro do arquivo.";

    try {
      const payload = (await response.json()) as AdminApiError;
      if (payload?.error) {
        message = payload.error;
      }
    } catch {
      // Keep fallback message.
    }

    throw new Error(message);
  }

  return (await response.json()) as AdminUploadSignedUrlPayload;
}

export async function listAdminUploadQuestions(
  fileId: string,
  input: { page?: number; pageSize?: number } = {},
): Promise<AdminUploadQuestionsPayload> {
  const qs = toQueryString({
    page: input.page ?? 1,
    pageSize: input.pageSize ?? 10,
  });

  const response = await fetch(`/api/admin/uploads/${fileId}/questions?${qs}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    let message = "Nao foi possivel carregar questoes do documento.";

    try {
      const payload = (await response.json()) as AdminApiError;
      if (payload?.error) {
        message = payload.error;
      }
    } catch {
      // Keep fallback message.
    }

    throw new Error(message);
  }

  return (await response.json()) as AdminUploadQuestionsPayload;
}

export async function deleteAdminUploadFile(fileId: string): Promise<void> {
  const response = await fetch(`/api/admin/uploads/${fileId}`, {
    method: "DELETE",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    let message = "Nao foi possivel remover upload.";

    try {
      const payload = (await response.json()) as AdminApiError;
      if (payload?.error) {
        message = payload.error;
      }
    } catch {
      // Keep fallback message.
    }

    throw new Error(message);
  }
}

export async function bulkDeleteAdminUploadFiles(ids: string[]): Promise<{ deleted: number }> {
  const response = await fetch("/api/admin/uploads", {
    method: "DELETE",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });

  if (!response.ok) {
    let message = "Nao foi possivel remover uploads.";

    try {
      const payload = (await response.json()) as AdminApiError;
      if (payload?.error) {
        message = payload.error;
      }
    } catch {
      // Keep fallback message.
    }

    throw new Error(message);
  }

  return (await response.json()) as { deleted: number };
}

export type DuplicateGroup = {
  ids: string[];
  statements: string[];
  externalIds: string[];
  certificationCode: string | null;
};

export async function findAdminQuestionDuplicates(certificationCode?: string): Promise<{
  groups: DuplicateGroup[];
  method: string;
  total: number;
}> {
  const params = new URLSearchParams();
  if (certificationCode) params.set("certificationCode", certificationCode);
  const res = await fetch(`/api/admin/questions/duplicates?${params.toString()}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    const data = (await res.json()) as { error?: string };
    throw new Error(data.error ?? "Falha ao buscar duplicatas.");
  }
  return res.json() as Promise<{ groups: DuplicateGroup[]; method: string; total: number }>;
}

export async function getAdminMetricsQuestions(days = 30): Promise<AdminMetricsQuestions> {
  const response = await fetch(`/api/admin/metrics/questions?days=${days}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar metricas de questoes.");
  }

  return (await response.json()) as AdminMetricsQuestions;
}

export async function getAdminMetricsUsers(days = 30): Promise<AdminMetricsUsers> {
  const response = await fetch(`/api/admin/metrics/users?days=${days}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar metricas de usuarios.");
  }

  return (await response.json()) as AdminMetricsUsers;
}

export async function getAdminMetricsEngagement(days = 30): Promise<AdminMetricsEngagement> {
  const response = await fetch(`/api/admin/metrics/engagement?days=${days}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar metricas de engajamento.");
  }

  return (await response.json()) as AdminMetricsEngagement;
}

export async function getBehavioralEmailStatus(): Promise<BehavioralEmailStatus> {
  const response = await fetch("/api/admin/behavioral-email", {
    method: "GET",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Nao foi possivel carregar status de emails comportamentais.");
  }

  return (await response.json()) as BehavioralEmailStatus;
}

export async function toggleBehavioralEmail(enabled: boolean): Promise<void> {
  const response = await fetch("/api/admin/behavioral-email", {
    method: "PATCH",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ enabled }),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(payload.error ?? "Nao foi possivel alterar configuracao de emails automaticos.");
  }
}

export async function triggerBehavioralEmailAnalysis(): Promise<void> {
  const response = await fetch("/api/admin/behavioral-email/trigger", {
    method: "POST",
    cache: "no-store",
    credentials: "include",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(payload.error ?? "Nao foi possivel acionar analise de emails comportamentais.");
  }
}

export async function cancelAdminIngestionJob(jobId: string): Promise<void> {
  const response = await fetch(`/api/admin/uploads/jobs/${jobId}`, {
    method: "PATCH",
    cache: "no-store",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "cancel" }),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as AdminApiError;
    throw new Error(payload.error ?? "Nao foi possivel cancelar processamento.");
  }
}
