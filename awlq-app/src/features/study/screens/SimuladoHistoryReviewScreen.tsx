"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/AppLayout";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { QuestionReviewPanel } from "@/features/study/components/QuestionReviewPanel";
import { SimuladoScoreGauge } from "@/features/study/components/SimuladoScoreGauge";
import { SimuladoResultOverview } from "@/features/study/components/simulado/SimuladoResultOverview";
import {
  fetchWeakServices,
  fetchStudyHistoryItemById,
  StudyHistoryItem,
  WeakServiceItem,
} from "@/features/study/services";
import { normalizeOptionText } from "@/lib/study-option-text";
import { isCorrectAnswer, normalizeQuestionType } from "@/lib/study-answer-utils";
import { QuestionOption } from "@/lib/types";
import { useReviewExplanations } from "@/features/study/review/hooks/useReviewExplanations";
import { fromHistorySnapshot } from "@/features/study/review/adapters";
import { buildReviewMetrics, filterReviewItems } from "@/features/study/review/review-filters";
import { SimuladoReviewFilters } from "@/features/study/components/simulado/SimuladoReviewFilters";

type ReviewFilter = "all" | "wrong" | "partial" | "correct";
type ResultTab = "score" | "review" | "gaps";

type SimuladoHistoryReviewScreenProps = {
  historyId: string;
};

export function SimuladoHistoryReviewScreen({ historyId }: SimuladoHistoryReviewScreenProps) {
  const [session, setSession] = useState<StudyHistoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resultTab, setResultTab] = useState<ResultTab>("score");
  const [historicalWeakServices, setHistoricalWeakServices] = useState<WeakServiceItem[]>([]);
  const [nextStepsOpen, setNextStepsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState<"all" | "fast" | "slow">("all");
  const [markedOnly, setMarkedOnly] = useState(false);
  const [confidenceFilter, setConfidenceFilter] = useState<"all" | "false-belief" | "lucky-guess">("all");
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [showExplanations, setShowExplanations] = useState(true);
  const explanationState = useReviewExplanations({ historyId });
  const {
    loadingByQuestion: loadingExplanationByQuestion,
    failedByQuestion: failedExplanationByQuestion,
    removedFromBank: removedFromDbByQuestion,
    cacheByQuestion: explanationCacheByQuestion,
    generate: generateExplanation,
    retry: retryExplanation,
  } = explanationState;
  const isMountedRef = useRef(true);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);


  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      setLoading(true);
      setError(null);

      try {
        const payload = await fetchStudyHistoryItemById(historyId);
        if (payload.sessionType !== "SIMULADO") {
          throw new Error("Este item nao pertence a um simulado.");
        }

        if (!cancelled) {
          setSession(payload);
          setSelectedQuestionId(payload.answersSnapshot[0]?.questionId ?? null);
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError instanceof Error ? requestError.message : "Erro ao carregar revisao do simulado.");
          setSession(null);
          setSelectedQuestionId(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSession();

    return () => {
      cancelled = true;
    };
  }, [historyId]);

  const snapshots = useMemo(() => session?.answersSnapshot ?? [], [session?.answersSnapshot]);
  const historyReviewItems = useMemo(() => session ? fromHistorySnapshot(snapshots, session).items : [], [session, snapshots]);
  // Multi-select questions with some but not all correct options selected are "partial",
  // not "wrong" (see getAnswerOutcome) — the header badges mirror that split so "Erradas"
  // matches exactly what the "wrong" filter tab shows below, instead of silently folding
  // partial answers into the wrong count (correct + wrong + partial always == total).
  const reviewOutcomes = useMemo(() => buildReviewMetrics(historyReviewItems).outcomes, [historyReviewItems]);
  const filteredReviewItems = useMemo(() => filterReviewItems(historyReviewItems, {
    outcome: filter,
    topic: topicFilter,
    time: timeFilter,
    markedOnly,
    confidence: confidenceFilter,
  }), [historyReviewItems, filter, topicFilter, timeFilter, markedOnly, confidenceFilter]);

  const snapshotsWithResult = useMemo(
    () =>
      snapshots.map((item) => {
        const questionType = normalizeQuestionType(item.questionType);
        const correct = isCorrectAnswer({
          questionType,
          selectedOption: item.selectedOption,
          selectedOptions: item.selectedOptions,
          correctOption: item.correctOption,
          correctOptions: item.correctOptions,
        });

        return {
          ...item,
          questionType,
          correct,
        };
      }),
    [snapshots],
  );

  const filteredQuestionIds = new Set(filteredReviewItems.map((item) => item.questionId));
  const filteredSnapshots = snapshotsWithResult.filter((item) => filteredQuestionIds.has(item.questionId));
  const historyTopics = [...new Set(historyReviewItems.map((item) => item.topic?.trim() || "OUTROS"))];

  const selectedIndex = filteredSnapshots.findIndex((item) => item.questionId === selectedQuestionId);
  const selectedQuestion = selectedIndex >= 0 ? filteredSnapshots[selectedIndex] : (filteredSnapshots[0] ?? null);
  const selectedCachedExplanation = selectedQuestion
    ? explanationCacheByQuestion[selectedQuestion.questionId]
    : undefined;
  const selectedSummary = selectedCachedExplanation?.summary ?? selectedQuestion?.explanationSummary;
  const selectedReviewOptions = useMemo(() => {
    if (!selectedQuestion) {
      return [];
    }

    const selectedLabels = Array.isArray(selectedQuestion.selectedOptions)
      ? selectedQuestion.selectedOptions
      : [selectedQuestion.selectedOption];
    const correctLabels = Array.isArray(selectedQuestion.correctOptions)
      ? selectedQuestion.correctOptions
      : [selectedQuestion.correctOption];

    return (Object.entries(selectedQuestion.options)
      .map(([option, optionText]) => ({
        option,
        text: normalizeOptionText(optionText),
      }))
      .filter((item) => item.text.length > 0)
      .map(({ option, text }) => ({
        option: option as QuestionOption,
        text,
        explanation:
          selectedCachedExplanation?.options?.[option as QuestionOption] ??
          selectedQuestion.explanations[option] ??
          "Sem explicacao adicional.",
        isCorrect: correctLabels.includes(option),
        isSelected: selectedLabels.includes(option),
      })) ?? []) as Array<{
      option: QuestionOption;
      text: string;
      explanation: string;
      isCorrect: boolean;
      isSelected: boolean;
    }>;
  }, [selectedCachedExplanation, selectedQuestion]);

  useEffect(() => {
    if (filteredSnapshots.length === 0) {
      setSelectedQuestionId(null);
      return;
    }

    if (!selectedQuestionId || !filteredSnapshots.some((item) => item.questionId === selectedQuestionId)) {
      setSelectedQuestionId(filteredSnapshots[0].questionId);
    }
  }, [filteredSnapshots, selectedQuestionId]);

  useEffect(() => {
    if (!selectedQuestion) return;
    void generateExplanation(selectedQuestion, (questionId, summary, options) => {
      setSession((previous) => {
        if (!previous) return previous;
        return {
          ...previous,
          answersSnapshot: previous.answersSnapshot.map((answer) => answer.questionId !== questionId ? answer : {
            ...answer,
            explanationSummary: summary,
            explanations: { ...answer.explanations, ...options },
          }),
        };
      });
    });
  }, [generateExplanation, selectedQuestion]);

  function handleRetryExplanation(questionId: string) {
    retryExplanation(questionId);
    setSession((previous) => previous ? {
      ...previous,
      answersSnapshot: previous.answersSnapshot.map((answer) => answer.questionId !== questionId ? answer : { ...answer, explanationSummary: "" }),
    } : previous);
  }

  function openNeighborQuestion(delta: number) {
    if (!selectedQuestion || filteredSnapshots.length === 0) {
      return;
    }

    const current = filteredSnapshots.findIndex((item) => item.questionId === selectedQuestion.questionId);
    if (current < 0) {
      return;
    }

    const nextIndex = Math.max(0, Math.min(filteredSnapshots.length - 1, current + delta));
    setSelectedQuestionId(filteredSnapshots[nextIndex].questionId);
  }

  const wrongCount = snapshotsWithResult.filter((item) => !item.correct).length;
  const correctCount = snapshotsWithResult.filter((item) => item.correct).length;
  const scorePoints = session
    ? session.totalQuestions > 0
      ? Math.round((session.correctAnswers / session.totalQuestions) * 1000)
      : Math.round((session.scorePercent / 100) * 1000)
    : 0;
  const exportPayload = useMemo(() => session ? ({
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
    score: { points: scorePoints, maxPoints: 1000, minimumCertificationPoints: 700 },
    metrics: { totalQuestions: snapshotsWithResult.length, correctAnswers: correctCount, wrongAnswers: wrongCount },
    questions: snapshotsWithResult.map((item) => ({
      questionId: item.questionId,
      statement: item.statement,
      questionType: item.questionType ?? null,
      options: item.options,
      correctOption: item.correctOption,
      correctOptions: item.correctOptions ?? null,
      userAnswer: item.selectedOptions ?? item.selectedOption,
      isCorrect: item.correct,
      explanationSummary: item.explanationSummary ?? null,
      explanations: item.explanations,
    })),
  }) : null, [session, scorePoints, snapshotsWithResult, correctCount, wrongCount]);
  const aiPrompt = session ? `Analise o resultado do meu simulado AWS usando o JSON exportado como fonte de verdade. Não invente dados ausentes. Revise cada questão errada, explique o gabarito e proponha um plano prático de estudo de 7 dias com revisão ativa e questões de acompanhamento. Considere o score e as explicações disponíveis.\n\nResumo: ${correctCount} acertos e ${wrongCount} erros em ${snapshotsWithResult.length} questões (${session.scorePercent}%). O histórico não contém tópico, confiança, marcações ou tempo por questão.` : "";

  function exportResult() {
    if (!exportPayload) return;
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `simulado-${session?.certificationCode ?? "resultado"}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(aiPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { setCopied(false); }
  }

  useEffect(() => {
    let cancelled = false;
    void fetchWeakServices({ take: 8, sample: 35 }).then((items) => {
      if (!cancelled) setHistoricalWeakServices(items);
    }).catch(() => { if (!cancelled) setHistoricalWeakServices([]); });
    return () => { cancelled = true; };
  }, []);

  return (
    <AppLayout>
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 xl:px-8">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <PixelCard className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase text-[var(--pixel-accent)]">Revisao de Simulado</p>
              <h1 className="font-[var(--font-body)] text-2xl">Overview da prova finalizada</h1>
            </div>
            <Link href="/history">
              <PixelButton variant="ghost">Voltar ao historico</PixelButton>
            </Link>
          </div>

          {loading && (
            <p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">Carregando revisao...</p>
          )}

          {error && !loading && <p className="font-[var(--font-body)] text-sm text-red-300">{error}</p>}

          {session && !loading && (
            <div className="space-y-3">
              <p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">
                {session.title} · {session.certificationCode ?? "Certificacao nao definida"} ·{" "}
                {new Date(session.completedAt).toLocaleString("pt-BR")}
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="border-2 border-[var(--pixel-border)] bg-[var(--pixel-muted)] px-2 py-1">
                  Score {session.scorePercent}%
                </span>
                <span className="border-2 border-[var(--pixel-border)] bg-[var(--pixel-muted)] px-2 py-1">
                  {session.correctAnswers}/{session.totalQuestions} corretas
                </span>
                <span className="border-2 border-[#2ecc71] bg-green-900/25 px-2 py-1">Corretas: {reviewOutcomes.correct}</span>
                {reviewOutcomes.partial > 0 && (
                  <span className="border-2 border-[#f39c12] bg-orange-900/25 px-2 py-1">Parciais: {reviewOutcomes.partial}</span>
                )}
                <span className="border-2 border-[#e74c3c] bg-red-900/25 px-2 py-1">Erradas: {reviewOutcomes.wrong}</span>
                {session.durationSeconds != null && (
                  <span className="border-2 border-[var(--pixel-border)] bg-[var(--pixel-muted)] px-2 py-1">
                    {Math.floor(session.durationSeconds / 60)}m {session.durationSeconds % 60}s
                  </span>
                )}
              </div>

            </div>
          )}
        </PixelCard>
        {session && (
          <PixelCard className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="h-40 w-40 overflow-hidden border-2 border-[var(--pixel-border)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={session.packArtworkUrl ?? "https://djitwkagdqgbhanenonk.supabase.co/storage/v1/object/public/aws-lab-quest/cert-badges/527007c2-c79f-4240-8a20-4b502c2f5b04.png"}
                alt={session.packName ?? session.title}
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">Pack do simulado</p>
              <h2 className="font-[var(--font-body)] text-lg">{session.packName ?? session.title}</h2>
            </div>
          </PixelCard>
        )}
        </div>

        {!loading && !error && session && (
          <>
          <PixelCard className="space-y-4">
            <div className="flex flex-wrap justify-end gap-2">
              <PixelButton variant="ghost" onClick={() => setNextStepsOpen(true)}>O que fazer agora?</PixelButton>
              <PixelButton onClick={exportResult}>Exportar resultado</PixelButton>
            </div>
            <div role="tablist" aria-label="Resultado do simulado" onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              const tabs: ResultTab[] = ["score", "review", "gaps"];
              const next = (tabs.indexOf(resultTab) + (event.key === "ArrowRight" ? 1 : 2)) % 3;
              setResultTab(tabs[next]); tabRefs.current[next]?.focus();
            }} className="flex flex-wrap border-b border-[var(--pixel-border)]">
              {([["score", "Score"], ["review", "Revisão"], ["gaps", "Pontos fortes e fracos"]] as const).map(([tab, label], index) => <button key={tab} ref={(element) => { tabRefs.current[index] = element; }} id={`history-simulado-tab-${tab}`} type="button" role="tab" aria-selected={resultTab === tab} aria-controls={`history-simulado-panel-${tab}`} tabIndex={resultTab === tab ? 0 : -1} onClick={() => setResultTab(tab)} className={`border-b-2 px-4 py-3 font-mono text-[10px] uppercase ${resultTab === tab ? "border-[var(--pixel-primary)] text-[var(--pixel-primary)]" : "border-transparent text-[var(--pixel-subtext)]"}`}>{label}</button>)}
            </div>
            {resultTab === "score" && <div id="history-simulado-panel-score" role="tabpanel" aria-labelledby="history-simulado-tab-score" tabIndex={0}><SimuladoResultOverview overview={{ points: scorePoints, maxPoints: 1000, minimumCertificationPoints: 700, bestArea: session.resultSummary?.bestArea ?? null, weakestArea: session.resultSummary?.weakestArea ?? null }} calculating={false} submitted loadingMotivationalMessage={false} motivationalMessage={session.resultSummary?.motivationalMessage ?? null} /></div>}
            {resultTab === "gaps" && <div id="history-simulado-panel-gaps" role="tabpanel" aria-labelledby="history-simulado-tab-gaps" tabIndex={0} className="space-y-3">
              {historicalWeakServices.length ? historicalWeakServices.map((item) => <p key={`${item.serviceCode}-${item.topic}`} className="font-[var(--font-body)] text-sm">{item.topic}: {item.errors}/{item.attempts} erros ({item.errorRate}%)</p>) : <p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">Ainda não há pontos fracos históricos disponíveis.</p>}
            </div>}
          </PixelCard>

          {resultTab === "review" && <div id="history-simulado-panel-review" role="tabpanel" aria-labelledby="history-simulado-tab-review" tabIndex={0} className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
            <section className="space-y-4">
              <PixelCard className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">Painel de revisao</p>
                  <div className="flex flex-wrap gap-2">
                    <PixelButton variant={filter === "all" ? "primary" : "ghost"} onClick={() => setFilter("all")}>
                      Todas
                    </PixelButton>
                    <PixelButton variant={filter === "wrong" ? "primary" : "ghost"} onClick={() => setFilter("wrong")}>
                      Erradas
                    </PixelButton>
                    {reviewOutcomes.partial > 0 && (
                      <PixelButton variant={filter === "partial" ? "primary" : "ghost"} onClick={() => setFilter("partial")}>
                        Parciais
                      </PixelButton>
                    )}
                    <PixelButton
                      variant={filter === "correct" ? "primary" : "ghost"}
                      onClick={() => setFilter("correct")}
                    >
                      Corretas
                    </PixelButton>
                  </div>
                </div>
                <SimuladoReviewFilters outcome={filter} onOutcomeChange={setFilter} topic={topicFilter} onTopicChange={setTopicFilter} topics={historyTopics} time={timeFilter} onTimeChange={setTimeFilter} confidence={confidenceFilter} onConfidenceChange={setConfidenceFilter} markedOnly={markedOnly} onMarkedOnlyChange={setMarkedOnly} />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">
                    Exibindo {filteredSnapshots.length} de {snapshotsWithResult.length} questoes
                  </p>
                  <PixelButton variant="ghost" onClick={() => setShowExplanations((prev) => !prev)}>
                    {showExplanations ? "Ocultar explicacoes" : "Mostrar explicacoes"}
                  </PixelButton>
                </div>
              </PixelCard>

              {!selectedQuestion && (
                <PixelCard>
                  <p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">
                    Nenhuma questao encontrada para o filtro selecionado.
                  </p>
                </PixelCard>
              )}

              {selectedQuestion && removedFromDbByQuestion[selectedQuestion.questionId] && (
                <div className="border border-yellow-700 bg-yellow-900/20 px-4 py-3">
                  <p className="font-mono text-[10px] uppercase text-yellow-400">Questão removida</p>
                  <p className="mt-1 font-[var(--font-body)] text-sm text-yellow-200">
                    Esta questão foi removida do banco pelo administrador. Os dados exibidos abaixo vêm do snapshot
                    salvo no momento da realização do simulado.
                  </p>
                </div>
              )}

              {selectedQuestion && (
                <PixelCard className="space-y-3">
                  <QuestionReviewPanel
                    isCorrect={selectedQuestion.correct}
                    summary={selectedSummary}
                    loading={Boolean(loadingExplanationByQuestion[selectedQuestion.questionId])}
                    loadingText="Gerando revisao com IA para esta questao..."
                    options={selectedReviewOptions}
                    showExplanations={showExplanations}
                    questionStatement={selectedQuestion.statement}
                    questionTypeLabel={
                      selectedQuestion.questionType === "multi" ? "Tipo multipla escolha" : "Tipo escolha unica"
                    }
                    questionIndex={selectedIndex + 1}
                    questionCount={filteredSnapshots.length}
                  />

                  {failedExplanationByQuestion[selectedQuestion.questionId] &&
                    !loadingExplanationByQuestion[selectedQuestion.questionId] && (
                      <div className="flex items-center justify-between gap-3 border border-yellow-700/50 bg-yellow-900/10 px-3 py-2">
                        <p className="font-mono text-[10px] text-yellow-400">
                          Nao foi possivel gerar a explicacao automaticamente.
                        </p>
                        <button
                          type="button"
                          onClick={() => handleRetryExplanation(selectedQuestion.questionId)}
                          className="shrink-0 border border-[var(--pixel-primary)] px-3 py-1.5 font-mono text-[10px] uppercase text-[var(--pixel-primary)] hover:bg-[var(--pixel-primary)]/10"
                        >
                          Gerar Explicacao
                        </button>
                      </div>
                    )}

                  <div className="flex flex-wrap justify-between gap-2">
                    <PixelButton variant="ghost" onClick={() => openNeighborQuestion(-1)}>
                      Anterior
                    </PixelButton>
                    <PixelButton onClick={() => openNeighborQuestion(1)}>Proxima</PixelButton>
                  </div>
                </PixelCard>
              )}
            </section>

            <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
              <PixelCard className="space-y-3">
                <p className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">Navegacao por questao</p>
                <ScrollArea className="h-72 w-full rounded-md border border-pixel-border">
                  <div className="grid grid-cols-5 gap-2 p-3">
                    {filteredSnapshots.map((item, index) => {
                      const isCurrent = item.questionId === selectedQuestion?.questionId;
                      const isRemoved = removedFromDbByQuestion[item.questionId];
                      return (
                        <button
                          key={`${item.questionId}-${index}`}
                          type="button"
                          onClick={() => setSelectedQuestionId(item.questionId)}
                          title={isRemoved ? "Questão removida do banco" : undefined}
                          className={`border px-2 py-2 font-mono text-[10px] uppercase ${
                            isCurrent
                              ? "border-[var(--pixel-primary)] bg-[var(--pixel-primary)]/20"
                              : isRemoved
                                ? "border-yellow-700 bg-yellow-900/20"
                                : item.correct
                                  ? "border-[#2ecc71] bg-green-900/20"
                                  : "border-[#e74c3c] bg-red-900/20"
                          }`}
                        >
                          {index + 1}
                        </button>
                      );
                    })}
                  </div>
                </ScrollArea>
              </PixelCard>
            </aside>
          </div>}
          </>
        )}
      </main>
      {nextStepsOpen && <div role="dialog" aria-modal="true" aria-labelledby="history-next-title" className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4">
        <PixelCard className="my-6 w-full max-w-2xl space-y-4">
          <div className="flex items-start justify-between gap-3"><div><p className="font-mono text-[10px] uppercase text-[var(--pixel-accent)]">Próximo passo</p><h2 id="history-next-title" className="font-[var(--font-body)] text-2xl">O que fazer agora?</h2></div><button type="button" aria-label="Fechar" onClick={() => setNextStepsOpen(false)} className="border-2 border-[var(--pixel-border)] px-3 py-1 font-mono">×</button></div>
          <p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">Resultado: {correctCount} acertos e {wrongCount} erros. Anexe o JSON exportado ou cole seu conteúdo depois do prompt em qualquer IA.</p>
          <label htmlFor="history-ai-prompt" className="font-mono text-[10px] uppercase">Prompt para copiar</label>
          <textarea id="history-ai-prompt" readOnly value={aiPrompt} className="min-h-48 w-full resize-y border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] p-3 font-[var(--font-body)] text-sm text-[var(--pixel-text)]" />
          <div className="flex flex-wrap justify-end gap-2"><PixelButton variant="ghost" onClick={() => setNextStepsOpen(false)}>Fechar</PixelButton><PixelButton onClick={() => void copyPrompt()}>{copied ? "Prompt copiado" : "Copiar prompt"}</PixelButton></div>
        </PixelCard>
      </div>}
    </AppLayout>
  );
}
