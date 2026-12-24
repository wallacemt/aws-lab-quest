"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { deleteMyReview, getMyReview, saveMyReview } from "../services/reviews-api";
import type { AppReview, ReviewInput } from "../types";

export function useMyReview() {
  const [review, setReview] = useState<AppReview | null | undefined>(undefined);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void getMyReview(controller.signal).then(
      ({ review }) => {
        if (!controller.signal.aborted) setReview(review);
      },
      (error: Error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      },
    );
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setLoadError("");
    setAttempt((value) => value + 1);
  }

  async function save(input: ReviewInput) {
    setBusy(true);
    try {
      const result = await saveMyReview(input);
      setReview(result.review);
      toast.success("Avaliação enviada para moderação.");
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível salvar sua avaliação.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteMyReview();
      setReview(null);
      toast.success("Avaliação excluída.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível excluir sua avaliação.",
      );
    } finally {
      setBusy(false);
    }
  }

  return { review, loadError, busy, retry, save, remove };
}
