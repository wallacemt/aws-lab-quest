"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PixelButton } from "@/components/ui/pixel-button";
import { AppLayout } from "@/components/layout/AppLayout";
import { PixelCard } from "@/components/ui/pixel-card";
import { SimuladoResultOverview } from "@/features/study/components/simulado/SimuladoResultOverview";
import {
  fetchStudyHistoryItemById,
  fetchWeakServices,
  type StudyHistoryItem,
  type WeakServiceItem,
} from "@/features/study/services";
import { useReviewExplanations } from "../hooks/useReviewExplanations";
import { fromHistorySnapshot } from "../adapters";
import { ReviewWorkspace } from "../components/ReviewWorkspace";
import type { ReviewItem } from "../types";

export function StudyReviewScreen({ historyId }: { historyId: string }) {
  const [tab, setTab] = useState<"score" | "review" | "gaps">("review");
  const [promptOpen, setPromptOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [weakServices, setWeakServices] = useState<WeakServiceItem[]>([]);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [session, setSession] = useState<StudyHistoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { generate, retry, loadingByQuestion, failedByQuestion } = useReviewExplanations({
    historyId,
  });

  useEffect(() => {
    let active = true;
    void fetchStudyHistoryItemById(historyId)
      .then((item) => {
        if (active) setSession(item);
      })
      .catch((reason: unknown) => {
        if (active)
          setError(reason instanceof Error ? reason.message : "Erro ao carregar revisão.");
      });
    return () => {
      active = false;
    };
  }, [historyId]);

  useEffect(() => {
    if (session?.sessionType !== "SIMULADO") return;
    let active = true;
    void fetchWeakServices({ take: 8, sample: 35 })
      .then((items) => {
        if (active) setWeakServices(items);
      })
      .catch(() => {
        if (active) setWeakServices([]);
      });
    return () => {
      active = false;
    };
  }, [historyId, session?.sessionType]);

  const review = useMemo(
    () => (session ? fromHistorySnapshot(session.answersSnapshot, session) : null),
    [session],
  );
  const handleSelectItem = useCallback(
    (item: ReviewItem) => {
      const snapshot = session?.answersSnapshot.find(
        (answer) => answer.questionId === item.questionId,
      );
      if (!snapshot || item.removedFromBank) return;
      void generate(snapshot, (questionId, summary, options) => {
        setSession((current) =>
          current
            ? {
                ...current,
                answersSnapshot: current.answersSnapshot.map((answer) =>
                  answer.questionId === questionId
                    ? {
                        ...answer,
                        explanationSummary: summary,
                        explanations: { ...answer.explanations, ...options },
                      }
                    : answer,
                ),
              }
            : current,
        );
      });
    },
    [generate, session],
  );

  const retryExplanation = useCallback(
    (questionId: string) => {
      retry(questionId);
      setSession((current) =>
        current
          ? {
              ...current,
              answersSnapshot: current.answersSnapshot.map((answer) =>
                answer.questionId === questionId ? { ...answer, explanationSummary: "" } : answer,
              ),
            }
          : current,
      );
    },
    [retry],
  );

  const exportData = useMemo(() => {
    if (!session) return null;
    const counts = review?.items.reduce(
      (all, item) => ({ ...all, [item.outcome]: all[item.outcome] + 1 }),
      { correct: 0, partial: 0, wrong: 0, unanswered: 0 },
    ) ?? { correct: 0, partial: 0, wrong: 0, unanswered: 0 };
    const points =
      session.totalQuestions > 0
        ? Math.round((session.correctAnswers / session.totalQuestions) * 1000)
        : Math.round((session.scorePercent / 100) * 1000);
    const payload = {
      metadata: {
        title: session.title,
        certificationCode: session.certificationCode ?? null,
        completedAt: session.completedAt,
        durationSeconds: session.durationSeconds ?? null,
        scorePercent: session.scorePercent,
        correctAnswers: session.correctAnswers,
        totalQuestions: session.totalQuestions,
        packName: session.packName ?? null,
      },
      score: { points, maxPoints: 1000, minimumCertificationPoints: 700 },
      metrics: {
        totalQuestions: review?.items.length ?? 0,
        correctAnswers: counts.correct,
        partialAnswers: counts.partial,
        wrongAnswers: counts.wrong,
        unanswered: counts.unanswered,
      },
      questions: session.answersSnapshot.map((item) => ({
        questionId: item.questionId,
        statement: item.statement ?? null,
        questionType: item.questionType ?? null,
        options: item.options ?? {},
        correctOption: item.correctOption ?? null,
        correctOptions: item.correctOptions ?? null,
        userAnswer: item.selectedOptions ?? item.selectedOption,
        isCorrect:
          review?.items.find((candidate) => candidate.questionId === item.questionId)?.outcome ===
          "correct",
        explanationSummary: item.explanationSummary ?? null,
        explanations: item.explanations ?? {},
      })),
    };
    const prompt = `Analise o resultado do meu simulado AWS usando o JSON exportado como fonte de verdade. Não invente dados ausentes. Revise cada questão errada, explique o gabarito e proponha um plano prático de estudo de 7 dias com revisão ativa e questões de acompanhamento. Considere o score e as explicações disponíveis.\n\nResumo: ${counts.correct} corretas, ${counts.partial} parciais, ${counts.wrong} erradas e ${counts.unanswered} sem resposta em ${review?.items.length ?? 0} questões (${session.scorePercent}%).`;
    return { payload, points, counts, prompt };
  }, [review, session]);

  const exportSession = useCallback(() => {
    if (!exportData) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(exportData.payload, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `simulado-${session?.certificationCode ?? historyId}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [exportData, historyId, session?.certificationCode]);

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(exportData?.prompt ?? "");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (error)
    return (
      <AppLayout>
        <PixelCard>{error}</PixelCard>
      </AppLayout>
    );
  if (!session || !review)
    return (
      <AppLayout>
        <PixelCard>Carregando revisão…</PixelCard>
      </AppLayout>
    );

  return (
    <AppLayout>
      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 xl:px-8">
        <PixelCard className="space-y-3">
          <p className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">
            Revisão · {review.session.kind}
          </p>
          <h1 className="font-reading text-xl font-semibold">{session.title}</h1>
          <p className="font-reading text-sm">
            {session.certificationCode ?? "Certificação não definida"} ·{" "}
            {new Date(session.completedAt).toLocaleString("pt-BR")}
          </p>
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="border-2 border-[var(--pixel-border)] px-2 py-1">
              Score {session.scorePercent}%
            </span>
            <span className="border-2 border-[var(--pixel-border)] px-2 py-1">
              {session.correctAnswers}/{session.totalQuestions} corretas
            </span>
            <span className="border-2 border-[var(--pixel-border)] px-2 py-1">
              +{session.gainedXp} XP
            </span>
          </div>
        </PixelCard>
        {review.session.kind === "SIMULADO" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Resultado do simulado"
                onKeyDown={(event) => {
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  event.preventDefault();
                  const tabs = ["score", "review", "gaps"] as const;
                  const next =
                    (tabs.indexOf(tab) + (event.key === "ArrowRight" ? 1 : 2)) % tabs.length;
                  setTab(tabs[next]);
                  tabRefs.current[next]?.focus();
                }}
                className="flex border-b-2 border-[var(--pixel-border)]"
              >
                {(
                  [
                    ["score", "Score"],
                    ["review", "Revisão"],
                    ["gaps", "Pontos fortes e fracos"],
                  ] as const
                ).map(([key, title], index) => (
                  <button
                    key={key}
                    ref={(element) => {
                      tabRefs.current[index] = element;
                    }}
                    id={`study-review-tab-${key}`}
                    type="button"
                    role="tab"
                    aria-selected={tab === key}
                    aria-controls={`study-review-panel-${key}`}
                    tabIndex={tab === key ? 0 : -1}
                    onClick={() => setTab(key)}
                    className={`min-h-11 border-b-2 px-3 font-mono text-[10px] uppercase ${tab === key ? "border-[var(--pixel-primary)] text-[var(--pixel-primary)]" : "border-transparent"}`}
                  >
                    {title}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <PixelButton variant="ghost" onClick={() => setPromptOpen(!promptOpen)}>
                  O que fazer agora?
                </PixelButton>
                <PixelButton onClick={exportSession}>Exportar resultado</PixelButton>
              </div>
            </div>
            {promptOpen && (
              <PixelCard className="space-y-3">
                <label htmlFor="review-ai-prompt" className="font-mono text-[10px] uppercase">
                  Prompt para copiar
                </label>
                <textarea
                  id="review-ai-prompt"
                  readOnly
                  value={exportData?.prompt ?? ""}
                  className="min-h-28 w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] p-3 font-reading text-sm"
                />
                <div className="flex justify-end">
                  <PixelButton onClick={() => void copyPrompt()}>
                    {copied ? "Prompt copiado" : "Copiar prompt"}
                  </PixelButton>
                </div>
              </PixelCard>
            )}
            {tab === "score" && exportData && (
              <div
                id="study-review-panel-score"
                role="tabpanel"
                aria-labelledby="study-review-tab-score"
                tabIndex={0}
              >
                <SimuladoResultOverview
                  overview={{
                    points: exportData.points,
                    maxPoints: 1000,
                    minimumCertificationPoints: 700,
                    bestArea: session.resultSummary?.bestArea ?? null,
                    weakestArea: session.resultSummary?.weakestArea ?? null,
                  }}
                  calculating={false}
                  submitted
                  loadingMotivationalMessage={false}
                  motivationalMessage={session.resultSummary?.motivationalMessage ?? null}
                />
              </div>
            )}
            {tab === "gaps" && (
              <div
                id="study-review-panel-gaps"
                role="tabpanel"
                aria-labelledby="study-review-tab-gaps"
                tabIndex={0}
                className="space-y-2"
              >
                {weakServices.length ? (
                  weakServices.map((item) => (
                    <p key={`${item.serviceCode}-${item.topic}`} className="font-reading text-sm">
                      {item.topic}: {item.errors}/{item.attempts} erros ({item.errorRate}%)
                    </p>
                  ))
                ) : (
                  <PixelCard className="space-y-2">
                    <h2 className="font-mono text-[10px] uppercase">Pontos fortes e fracos</h2>
                    <p>
                      Mais forte:{" "}
                      {session.resultSummary?.bestArea?.topic ?? "Sem dados disponíveis"}
                    </p>
                    <p>
                      Precisa revisar:{" "}
                      {session.resultSummary?.weakestArea?.topic ?? "Sem dados disponíveis"}
                    </p>
                    <p>{session.resultSummary?.motivationalMessage}</p>
                  </PixelCard>
                )}
              </div>
            )}
          </>
        )}
        {review.session.kind === "SIMULADO" ? (
          tab === "review" && (
            <div
              id="study-review-panel-review"
              role="tabpanel"
              aria-labelledby="study-review-tab-review"
              tabIndex={0}
            >
              <ReviewWorkspace
                items={review.items}
                session={review.session}
                capabilities={review.capabilities}
                readOnly={false}
                trustLinks
                onSelectItem={handleSelectItem}
                loadingByQuestion={loadingByQuestion}
                failedByQuestion={failedByQuestion}
                onGenerateExplanation={retryExplanation}
              />
            </div>
          )
        ) : (
          <ReviewWorkspace
            items={review.items}
            session={review.session}
            capabilities={review.capabilities}
            readOnly={false}
            trustLinks
            onSelectItem={handleSelectItem}
            loadingByQuestion={loadingByQuestion}
            failedByQuestion={failedByQuestion}
            onGenerateExplanation={retryExplanation}
          />
        )}
      </main>
    </AppLayout>
  );
}
