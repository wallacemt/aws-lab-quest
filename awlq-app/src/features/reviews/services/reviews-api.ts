import type {
  AdminReview,
  AdminReviewPage,
  AppReview,
  ModerationAction,
  ReviewInput,
  ReviewStatus,
} from "../types";

async function reviewRequest(path: string, fallback: string, options?: RequestInit) {
  const response = await fetch(path, { cache: "no-store", ...options }).catch(() => {
    throw new Error(fallback);
  });
  if (!response.ok) {
    if (response.status === 401) throw new Error("Entre na sua conta para continuar.");
    if (response.status === 403) throw new Error("Você não tem acesso a esta ação.");
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? fallback);
  }
  return response;
}

export async function getMyReview(signal: AbortSignal): Promise<{ review: AppReview | null }> {
  const response = await reviewRequest(
    "/api/reviews/me",
    "Não foi possível carregar sua avaliação.",
    { signal },
  );
  return response.json();
}

export async function saveMyReview(input: ReviewInput): Promise<{ review: AppReview }> {
  const response = await reviewRequest(
    "/api/reviews/me",
    "Não foi possível salvar sua avaliação.",
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  return response.json();
}

export async function deleteMyReview() {
  await reviewRequest("/api/reviews/me", "Não foi possível excluir sua avaliação.", {
    method: "DELETE",
  });
}

export async function listReviews(
  status: ReviewStatus | "",
  page: number,
  signal: AbortSignal,
): Promise<AdminReviewPage> {
  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set("status", status);
  const response = await reviewRequest(
    `/api/admin/reviews?${params}`,
    "Não foi possível carregar as avaliações.",
    { signal },
  );
  return response.json();
}

export async function moderateReview(review: AdminReview, action: ModerationAction) {
  await reviewRequest(
    `/api/admin/reviews/${encodeURIComponent(review.id)}`,
    "Não foi possível moderar a avaliação.",
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, updatedAt: review.updatedAt }),
    },
  );
}
