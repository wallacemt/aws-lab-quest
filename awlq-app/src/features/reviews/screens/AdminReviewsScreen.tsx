"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { listReviews, moderateReview } from "../services/reviews-api";
import {
  REVIEW_STATUSES,
  REVIEW_STATUS_LABELS,
  type AdminReview,
  type AdminReviewPage,
  type ModerationAction,
  type ReviewStatus,
} from "../types";

export function AdminReviewsScreen() {
  const [status, setStatus] = useState<ReviewStatus | "">("pending");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<AdminReviewPage | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void listReviews(status, page, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult(data);
      },
      (error: Error) => {
        if (!controller.signal.aborted) setError(error.message);
      },
    );
    return () => controller.abort();
  }, [status, page, refresh]);

  function clearList() {
    setResult(null);
    setError("");
  }

  function reload() {
    clearList();
    setRefresh((value) => value + 1);
  }

  async function moderate(review: AdminReview, action: ModerationAction) {
    setBusy(true);
    try {
      await moderateReview(review, action);
      toast.success("Avaliação atualizada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível moderar a avaliação.");
    } finally {
      reload();
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5 text-pixel-text">
      <h1 className="font-mono text-lg uppercase">Moderação de avaliações</h1>
      <p className="text-sm text-pixel-subtext">
        Antes de aprovar, confira se o texto pode ser publicado sem expor dados pessoais.
      </p>
      <label className="flex flex-wrap items-center gap-3">
        Status
        <select
          className="border-2 border-pixel-border bg-pixel-card p-2 text-pixel-text"
          value={status}
          disabled={busy}
          onChange={(event) => {
            clearList();
            setPage(1);
            setStatus(REVIEW_STATUSES.find((value) => value === event.target.value) ?? "");
          }}
        >
          <option value="">Todas</option>
          {REVIEW_STATUSES.map((value) => (
            <option key={value} value={value}>
              {REVIEW_STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      {error ? (
        <>
          <p role="alert">{error}</p>
          <PixelButton onClick={reload} variant="ghost">
            Tentar novamente
          </PixelButton>
        </>
      ) : !result ? (
        <p role="status">Carregando avaliações...</p>
      ) : (
        <>
          {!result.reviews.length && <p role="status">Nenhuma avaliação nesta página.</p>}
          <ul className="space-y-4">
            {result.reviews.map((review) => (
              <li key={review.id}>
                <PixelCard className="space-y-3">
                  <p className="font-bold">
                    {review.user.username ? `@${review.user.username}` : "Sem nome de usuário"} ·{" "}
                    {review.rating}/5 estrelas
                  </p>
                  <p className="text-sm text-pixel-subtext">
                    {REVIEW_STATUS_LABELS[review.status]}
                    {review.featured && " · Em destaque"}
                  </p>
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{review.text}</p>
                  <div className="flex flex-wrap gap-3">
                    {review.status !== "approved" && review.publicConsent && (
                      <PixelButton disabled={busy} onClick={() => void moderate(review, "approve")}>
                        Aprovar
                      </PixelButton>
                    )}
                    {review.status !== "rejected" && (
                      <PixelButton
                        variant="danger"
                        disabled={busy}
                        onClick={() => void moderate(review, "reject")}
                      >
                        Rejeitar
                      </PixelButton>
                    )}
                    {review.status === "approved" && review.publicConsent && (
                      <PixelButton
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          void moderate(review, review.featured ? "unfeature" : "feature")
                        }
                      >
                        {review.featured ? "Retirar destaque" : "Destacar"}
                      </PixelButton>
                    )}
                  </div>
                </PixelCard>
              </li>
            ))}
          </ul>
          {(page > 1 || result.total > result.pageSize) && (
            <div className="flex flex-wrap items-center gap-3">
              <PixelButton
                variant="ghost"
                disabled={busy || page === 1}
                onClick={() => {
                  clearList();
                  setPage(page - 1);
                }}
              >
                Anterior
              </PixelButton>
              <span>Página {page}</span>
              <PixelButton
                variant="ghost"
                disabled={busy || page * result.pageSize >= result.total}
                onClick={() => {
                  clearList();
                  setPage(page + 1);
                }}
              >
                Próxima
              </PixelButton>
            </div>
          )}
        </>
      )}
    </section>
  );
}
