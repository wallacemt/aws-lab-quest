"use client";

import { useState, type FormEvent } from "react";
import { PixelButton } from "@/components/ui/pixel-button";
import { REVIEW_MAX_LENGTH, REVIEW_MIN_LENGTH, type AppReview, type ReviewInput } from "../types";

interface ReviewFormProps {
  review: AppReview | null;
  busy: boolean;
  onSave: (input: ReviewInput) => Promise<void>;
  onCancel: () => void;
}

export function ReviewForm({ review, busy, onSave, onCancel }: ReviewFormProps) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [text, setText] = useState(review?.text ?? "");
  const [publicConsent, setPublicConsent] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSave({ rating, text, publicConsent });
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset className="space-y-5" disabled={busy}>
        <fieldset className="space-y-2">
          <legend className="font-mono text-xs uppercase">Sua nota</legend>
          <div className="flex flex-wrap gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} className="cursor-pointer">
                <input
                  type="radio"
                  className="peer sr-only"
                  name="rating"
                  value={value}
                  checked={rating === value}
                  onChange={() => setRating(value)}
                  required
                />
                <span className="sr-only">
                  {value} {value === 1 ? "estrela" : "estrelas"}
                </span>
                <span
                  aria-hidden="true"
                  className="grid size-11 place-items-center text-3xl text-pixel-text peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--pixel-primary)]"
                >
                  {value <= rating ? "★" : "☆"}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="space-y-2">
          <label htmlFor="review-text" className="block font-mono text-xs uppercase">
            Sua avaliação
          </label>
          <p id="review-help" className="text-sm text-pixel-subtext">
            Escreva pelo menos {REVIEW_MIN_LENGTH} caracteres. Evite incluir dados pessoais no
            texto.
          </p>
          <textarea
            id="review-text"
            className="w-full border-2 border-pixel-border bg-[var(--pixel-bg)] p-3 text-pixel-text"
            rows={5}
            minLength={REVIEW_MIN_LENGTH}
            maxLength={REVIEW_MAX_LENGTH}
            aria-describedby="review-help review-counter"
            value={text}
            onChange={(event) => setText(event.target.value)}
            required
          />
          <p id="review-counter" className="text-right text-sm tabular-nums text-pixel-subtext">
            {text.length}/{REVIEW_MAX_LENGTH} caracteres
          </p>
        </div>

        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 size-4 shrink-0 accent-[var(--pixel-primary)]"
            checked={publicConsent}
            onChange={(event) => setPublicConsent(event.target.checked)}
            required
          />
          Autorizo exibir meu nome de usuário e esta avaliação publicamente na página inicial do AWS
          Lab Quest
        </label>

        <div className="flex flex-wrap gap-3">
          <PixelButton
            type="submit"
            disabled={!rating || !publicConsent || text.trim().length < REVIEW_MIN_LENGTH}
          >
            {busy ? "Salvando..." : "Enviar para moderação"}
          </PixelButton>
          {review && (
            <PixelButton type="button" variant="ghost" onClick={onCancel}>
              Cancelar
            </PixelButton>
          )}
        </div>
      </fieldset>
    </form>
  );
}
