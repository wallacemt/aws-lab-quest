"use client";

import { useState } from "react";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { ReviewForm } from "../components/ReviewForm";
import { useMyReview } from "../hooks/useMyReview";
import { REVIEW_STATUS_LABELS } from "../types";

export function ReviewScreen() {
  const { review, loadError, busy, retry, save, remove } = useMyReview();
  const [editing, setEditing] = useState(false);

  return (
    <main className="mx-auto max-w-2xl space-y-5 px-4 py-8 text-pixel-text">
      <h1 className="font-mono text-lg uppercase">Avaliar o AWS Lab Quest</h1>
      <PixelCard className="space-y-4">
        {loadError ? (
          <>
            <p role="alert">{loadError}</p>
            <PixelButton onClick={retry} variant="ghost">
              Tentar novamente
            </PixelButton>
          </>
        ) : review === undefined ? (
          <p role="status">Carregando sua avaliação...</p>
        ) : !review || editing ? (
          <>
            {review?.status === "approved" && (
              <p className="text-sm text-pixel-subtext">
                Ao salvar, a avaliação sai da página inicial até ser aprovada novamente.
              </p>
            )}
            <ReviewForm
              review={review}
              busy={busy}
              onSave={async (input) => {
                if (await save(input)) setEditing(false);
              }}
              onCancel={() => setEditing(false)}
            />
          </>
        ) : (
          <>
            <h2 className="font-mono text-xs uppercase">Sua avaliação</h2>
            <p className="text-sm" role="status">
              {REVIEW_STATUS_LABELS[review.status]} · {review.rating}/5 estrelas
            </p>
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{review.text}</p>
            <div className="flex flex-wrap gap-3">
              <PixelButton onClick={() => setEditing(true)} disabled={busy} variant="ghost">
                Editar
              </PixelButton>
              <PixelButton
                disabled={busy}
                variant="danger"
                onClick={() => {
                  if (window.confirm("Excluir sua avaliação e retirá-la da página inicial?"))
                    void remove();
                }}
              >
                {busy ? "Excluindo..." : "Excluir"}
              </PixelButton>
            </div>
          </>
        )}
      </PixelCard>
    </main>
  );
}
