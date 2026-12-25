"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChartNoAxesColumn,
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock3,
  Contrast,
  Grid3X3,
  List,
  SlidersHorizontal,
  TriangleAlert,
  X,
} from "lucide-react";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { PixelSegmented } from "@/components/ui/pixel-segmented";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { QuestionReviewPanel } from "@/features/study/components/QuestionReviewPanel";
import { buildReviewMetrics, filterReviewItems } from "../review-filters";
import { useReviewViewMode } from "../hooks/useReviewViewMode";
import type { ReviewCapabilities, ReviewFilters, ReviewItem, ReviewSession } from "../types";

const outcomeNames = {
  correct: "correta",
  partial: "parcial",
  wrong: "errada",
  unanswered: "sem resposta",
} as const;
const outcomeIcons = {
  correct: CircleCheck,
  partial: Contrast,
  wrong: CircleX,
  unanswered: CircleDashed,
} as const;
const initialFilters: ReviewFilters = {
  outcome: "all",
  topic: "all",
  time: "all",
  confidence: "all",
  markedOnly: false,
};

function formatSeconds(seconds: number) {
  if (seconds >= 3600)
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}min`;
  if (seconds >= 60) return `${Math.floor(seconds / 60)}min ${Math.round(seconds % 60)}s`;
  return `${Math.round(seconds)} s`;
}

export function ReviewWorkspace({
  items,
  session,
  capabilities,
  readOnly = false,
  trustLinks = true,
  onGenerateExplanation,
  onSelectItem,
  loadingByQuestion = {},
  failedByQuestion = {},
}: {
  items: ReviewItem[];
  session: ReviewSession;
  capabilities: ReviewCapabilities;
  readOnly?: boolean;
  trustLinks?: boolean;
  onGenerateExplanation?: (questionId: string) => void;
  onSelectItem?: (item: ReviewItem) => void;
  loadingByQuestion?: Record<string, boolean>;
  failedByQuestion?: Record<string, boolean>;
}) {
  const [viewMode, setViewMode] = useReviewViewMode(session.kind);
  const [filters, setFilters] = useState<ReviewFilters>(initialFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(items[0]?.questionId ?? null);
  const [navOpen, setNavOpen] = useState(false);
  const filtered = useMemo(
    () => (!readOnly && viewMode === "metrics" ? filterReviewItems(items, filters) : items),
    [items, filters, viewMode, readOnly],
  );
  const selectedIndex = filtered.findIndex((item) => item.questionId === selectedId);
  const currentIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const selected = filtered[currentIndex];
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!selected) return;
    onSelectItem?.(selected);
  }, [onSelectItem, selected]);
  const metrics = useMemo(() => buildReviewMetrics(items), [items]);
  const topics = useMemo(
    () =>
      [
        ...new Set(
          items
            .map((item) => item.topic?.trim())
            .filter((topic): topic is string => Boolean(topic)),
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [items],
  );

  function selectItem(item: ReviewItem) {
    setSelectedId(item.questionId);
    setNavOpen(false);
    requestAnimationFrame(() => {
      panelRef.current?.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
      panelRef.current?.querySelector("h2")?.focus();
    });
  }

  function navigate(delta: number) {
    const next = filtered[Math.max(0, Math.min(filtered.length - 1, currentIndex + delta))];
    if (next) selectItem(next);
  }

  const questionNav = (
    <nav aria-label="Questões da revisão" className="space-y-3">
      <p className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">IR PARA QUESTÃO</p>
      <div className="flex flex-wrap gap-2" aria-label="Distribuição dos resultados">
        {Object.entries(metrics.outcomes).map(([key, count]) => {
          const Icon = outcomeIcons[key as keyof typeof outcomeIcons];
          return (
            <span
              key={key}
              className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--pixel-subtext)]"
            >
              <Icon aria-hidden="true" size={12} />
              <span className="sr-only">{outcomeNames[key as keyof typeof outcomeNames]}:</span>
              {count}
            </span>
          );
        })}
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
        {filtered.map((item) => {
          const Icon = item.removedFromBank ? TriangleAlert : outcomeIcons[item.outcome];
          return (
            <button
              key={item.questionId}
              type="button"
              onClick={() => selectItem(item)}
              aria-current={selected?.questionId === item.questionId ? "true" : undefined}
              aria-label={`Questão ${item.index + 1}, ${outcomeNames[item.outcome]}${item.markedForReview ? ", marcada para revisão" : ""}${item.removedFromBank ? ", removida" : ""}`}
              className={`relative min-h-11 border-2 font-mono text-[10px] text-[var(--pixel-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pixel-text)] ${item.outcome === "unanswered" || item.removedFromBank ? "border-dashed" : ""} ${selected?.questionId === item.questionId ? "-translate-y-0.5 border-[var(--pixel-text)] shadow-[2px_2px_0_0_var(--pixel-shadow)]" : ""}`}
            >
              <span>{item.index + 1}</span>
              <Icon aria-hidden="true" size={12} className="absolute right-0.5 top-0.5" />
              {item.markedForReview && capabilities.hasMarked && (
                <span aria-hidden="true" className="absolute bottom-0 left-0.5">
                  ⚑
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );

  return (
    <div className="space-y-4" data-study-session>
      {readOnly && (
        <details className="border-2 border-[var(--pixel-border)] p-3">
          <summary className="min-h-11 cursor-pointer font-mono text-[10px] uppercase">
            IR PARA QUESTÃO
          </summary>
          {questionNav}
        </details>
      )}
      {session.kind === "SIMULADO" && !readOnly && (
        <PixelSegmented
          legend="Modo de revisão"
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: "simple", label: "Simples", icon: <List size={14} /> },
            { value: "metrics", label: "Métricas", icon: <ChartNoAxesColumn size={14} /> },
          ]}
        />
      )}
      {session.kind === "SIMULADO" && !readOnly && viewMode === "metrics" && (
        <>
          <PixelCard className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase">
                Desempenho ·{" "}
                {Math.round((metrics.outcomes.correct / Math.max(items.length, 1)) * 100)}%
              </p>
              <p className="font-mono text-[10px]">ACERTO</p>
            </div>
            <div
              role="img"
              aria-label={`${metrics.outcomes.correct} corretas, ${metrics.outcomes.partial} parciais, ${metrics.outcomes.wrong} erradas, ${metrics.outcomes.unanswered} sem resposta`}
              className="flex h-3 overflow-hidden border-2 border-[var(--pixel-border)]"
            >
              {(["correct", "partial", "wrong", "unanswered"] as const).map((key) => (
                <span
                  key={key}
                  style={{
                    width: `${items.length ? (metrics.outcomes[key] / items.length) * 100 : 0}%`,
                    backgroundColor: `var(--pixel-outcome-${key === "correct" ? "correct" : key === "wrong" ? "wrong" : key === "partial" ? "partial" : "none"})`,
                  }}
                />
              ))}
            </div>
            <p className="font-[var(--font-body)] text-xs text-[var(--pixel-subtext)]">
              Parciais contam como erro no score, como no exame da AWS.
            </p>
            <div className="grid gap-3 md:grid-cols-[16rem_1fr]">
              <div className="space-y-2">
                {capabilities.hasTiming && metrics.time ? (
                  <dl className="grid grid-cols-2 gap-2 font-[var(--font-body)] text-sm">
                    <dt>TOTAL</dt>
                    <dd>{formatSeconds(metrics.time.totalSeconds)}</dd>
                    <dt>MÉDIA</dt>
                    <dd>{formatSeconds(metrics.time.averageSeconds)}</dd>
                    <dt>MEDIANA</dt>
                    <dd>{formatSeconds(metrics.time.medianSeconds)}</dd>
                  </dl>
                ) : (
                  <div className="border-2 border-dashed border-[var(--pixel-subtext)] bg-[var(--pixel-bg)] p-3 text-xs text-[var(--pixel-subtext)]">
                    <Clock3 aria-hidden="true" size={16} />
                    <b className="block font-mono text-[10px]">TEMPO POR QUESTÃO · INDISPONÍVEL</b>
                    <span>
                      Este simulado foi salvo antes de o app registrar o tempo de cada questão.
                    </span>
                    {session.durationSeconds != null && (
                      <p>Duração total: {formatSeconds(session.durationSeconds)}</p>
                    )}
                  </div>
                )}
              </div>
              <div>
                {capabilities.hasTopics ? (
                  metrics.topics
                    .slice()
                    .sort((a, b) => a.accuracyPercent - b.accuracyPercent)
                    .slice(0, 5)
                    .map((topic) => (
                      <button
                        key={topic.topic}
                        type="button"
                        onClick={() => setFilters((old) => ({ ...old, topic: topic.topic }))}
                        className="flex min-h-11 w-full items-center gap-2 border-b border-[var(--pixel-border)] text-left text-sm"
                      >
                        <span className="min-w-0 flex-1 truncate">{topic.topic}</span>
                        <span>
                          {topic.correct}/{topic.attempts} · {topic.accuracyPercent}%
                        </span>
                      </button>
                    ))
                ) : (
                  <p className="border-2 border-dashed border-[var(--pixel-subtext)] p-3 text-xs text-[var(--pixel-subtext)]">
                    Tópicos indisponíveis para este simulado.
                  </p>
                )}
              </div>
            </div>
          </PixelCard>
          <PixelCard className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <PixelSegmented
                legend="Resultado"
                value={filters.outcome}
                onChange={(outcome) => setFilters((old) => ({ ...old, outcome }))}
                options={(["all", "correct", "partial", "wrong", "unanswered"] as const)
                  .filter((key) => key === "all" || metrics.outcomes[key] > 0)
                  .map((key) => ({
                    value: key,
                    label: `${key === "all" ? "Todas" : outcomeNames[key]} ${key === "all" ? items.length : metrics.outcomes[key]}`,
                  }))}
              />
              <PixelButton
                variant="ghost"
                aria-expanded={filtersOpen}
                aria-controls="review-secondary-filters"
                onClick={() => setFiltersOpen((open) => !open)}
              >
                <SlidersHorizontal size={14} />
                Filtros
                {Object.values(filters).filter((value) => value !== "all" && value !== false)
                  .length > 0
                  ? ` · ${Object.values(filters).filter((value) => value !== "all" && value !== false).length}`
                  : ""}
              </PixelButton>
            </div>
            {filtersOpen && (
              <div
                id="review-secondary-filters"
                className="space-y-3 border-t-2 border-[var(--pixel-border)] pt-3"
              >
                {capabilities.hasTopics && (
                  <label className="block font-mono text-[10px] uppercase">
                    Tópico
                    <select
                      value={filters.topic}
                      onChange={(event) =>
                        setFilters((old) => ({ ...old, topic: event.target.value }))
                      }
                      className="mt-1 min-h-11 w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-2 font-[var(--font-body)] text-sm"
                    >
                      <option value="all">Todos os tópicos</option>
                      {topics.map((topic) => (
                        <option key={topic}>{topic}</option>
                      ))}
                    </select>
                  </label>
                )}
                {capabilities.hasTiming && (
                  <PixelSegmented
                    legend="Tempo"
                    value={filters.time}
                    onChange={(time) => setFilters((old) => ({ ...old, time }))}
                    options={[
                      { value: "all", label: "Qualquer" },
                      { value: "fast", label: "Rápidas" },
                      { value: "slow", label: "Demoradas" },
                    ]}
                  />
                )}
                {capabilities.hasConfidence && (
                  <PixelSegmented
                    legend="Confiança"
                    value={filters.confidence}
                    onChange={(confidence) => setFilters((old) => ({ ...old, confidence }))}
                    options={[
                      { value: "all", label: "Todas" },
                      { value: "false-belief", label: "Confiante e errou" },
                      { value: "lucky-guess", label: "Inseguro e acertou" },
                    ]}
                  />
                )}
                {capabilities.hasMarked && (
                  <label className="inline-flex min-h-11 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={filters.markedOnly}
                      onChange={(event) =>
                        setFilters((old) => ({ ...old, markedOnly: event.target.checked }))
                      }
                    />
                    Só marcadas para revisão
                  </label>
                )}
                {(!capabilities.hasTiming ||
                  !capabilities.hasConfidence ||
                  !capabilities.hasMarked) && (
                  <p className="font-[var(--font-body)] text-xs text-[var(--pixel-subtext)]">
                    Indisponível neste simulado:{" "}
                    {[
                      !capabilities.hasTiming && "tempo",
                      !capabilities.hasConfidence && "confiança",
                      !capabilities.hasMarked && "marcadas",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    .
                  </p>
                )}
              </div>
            )}
            {(filters.topic !== "all" ||
              filters.time !== "all" ||
              filters.confidence !== "all" ||
              filters.markedOnly) && (
              <div className="flex flex-wrap gap-2">
                {filters.topic !== "all" && (
                  <button
                    onClick={() => setFilters((old) => ({ ...old, topic: "all" }))}
                    className="min-h-11 border border-[var(--pixel-border)] px-2 font-mono text-[10px] uppercase"
                  >
                    Tópico: {filters.topic} <X size={12} className="inline" />
                  </button>
                )}
                {filters.time !== "all" && (
                  <button
                    onClick={() => setFilters((old) => ({ ...old, time: "all" }))}
                    className="min-h-11 border border-[var(--pixel-border)] px-2 font-mono text-[10px] uppercase"
                  >
                    Tempo: {filters.time} <X size={12} className="inline" />
                  </button>
                )}
                {filters.confidence !== "all" && (
                  <button
                    onClick={() => setFilters((old) => ({ ...old, confidence: "all" }))}
                    className="min-h-11 border border-[var(--pixel-border)] px-2 font-mono text-[10px] uppercase"
                  >
                    Confiança <X size={12} className="inline" />
                  </button>
                )}
                {filters.markedOnly && (
                  <button
                    onClick={() => setFilters((old) => ({ ...old, markedOnly: false }))}
                    className="min-h-11 border border-[var(--pixel-border)] px-2 font-mono text-[10px] uppercase"
                  >
                    Marcadas <X size={12} className="inline" />
                  </button>
                )}
                <button
                  onClick={() => setFilters(initialFilters)}
                  className="min-h-11 px-2 font-mono text-[10px] uppercase underline"
                >
                  Limpar
                </button>
              </div>
            )}
            <p
              aria-live="polite"
              className="font-[var(--font-body)] text-xs text-[var(--pixel-subtext)]"
            >
              Exibindo {filtered.length} de {items.length} questões
            </p>
          </PixelCard>
        </>
      )}
      {filtered.length === 0 ? (
        <PixelCard className="space-y-3">
          <p>Nenhuma questão com estes filtros.</p>
          <PixelButton variant="ghost" onClick={() => setFilters(initialFilters)}>
            Limpar filtros
          </PixelButton>
        </PixelCard>
      ) : (
        selected && (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <section
              id={`readonly-question-${selected.index}`}
              ref={panelRef}
              className="scroll-mt-24 space-y-3"
            >
              {selected.removedFromBank && (
                <PixelCard className="border-dashed border-[var(--pixel-subtext)]">
                  <p className="font-mono text-[10px] uppercase">Questão removida</p>
                  <p className="font-[var(--font-body)] text-sm">
                    Esta questão foi removida do banco. O enunciado e as alternativas não podem ser
                    exibidos com segurança.
                  </p>
                </PixelCard>
              )}
              <QuestionReviewPanel
                outcome={selected.outcome}
                summary={selected.summary}
                loading={loadingByQuestion[selected.questionId] ?? false}
                options={selected.removedFromBank ? [] : selected.options}
                questionStatement={selected.removedFromBank ? undefined : selected.statement}
                questionTypeLabel={
                  selected.questionType === "multi" ? "Múltipla escolha" : "Escolha única"
                }
                questionIndex={selected.index + 1}
                questionCount={items.length}
                trustLinks={trustLinks}
                removedFromBank={selected.removedFromBank}
                readOnly={readOnly}
                highlights={selected.highlights}
                flashcardSeed={selected.removedFromBank ? undefined : selected.flashcardSeed}
                onGenerateExplanation={() => onGenerateExplanation?.(selected.questionId)}
                failedExplanation={failedByQuestion[selected.questionId]}
              />
              {!readOnly && (
                <div className="grid grid-cols-[1fr_auto_1fr] items-center border-t-2 border-[var(--pixel-border)] pt-4">
                  <PixelButton
                    variant="ghost"
                    disabled={currentIndex === 0}
                    onClick={() => navigate(-1)}
                  >
                    ◀ Anterior
                  </PixelButton>
                  <span className="px-2 font-mono text-[10px]">
                    {currentIndex + 1}/{filtered.length}
                  </span>
                  <PixelButton
                    disabled={currentIndex === filtered.length - 1}
                    onClick={() => navigate(1)}
                  >
                    Próxima ▶
                  </PixelButton>
                </div>
              )}
              {readOnly && (
                <div className="flex justify-between border-t-2 border-[var(--pixel-border)] pt-3">
                  <PixelButton
                    variant="ghost"
                    disabled={currentIndex === 0}
                    onClick={() => navigate(-1)}
                  >
                    ◀ Anterior
                  </PixelButton>
                  <span className="px-2 font-mono text-[10px]">
                    {currentIndex + 1}/{filtered.length}
                  </span>
                  <PixelButton
                    variant="ghost"
                    disabled={currentIndex === filtered.length - 1}
                    onClick={() => navigate(1)}
                  >
                    Próxima ▶
                  </PixelButton>
                </div>
              )}
            </section>
            {!readOnly && (
              <aside className="hidden space-y-3 lg:sticky lg:top-24 lg:block lg:self-start">
                {questionNav}
              </aside>
            )}
            {!readOnly && (
              <div className="lg:hidden">
                <Sheet open={navOpen} onOpenChange={setNavOpen}>
                  <SheetTrigger asChild>
                    <PixelButton variant="ghost" aria-haspopup="dialog">
                      <Grid3X3 size={14} /> Ir para questão, {currentIndex + 1} de {filtered.length}
                    </PixelButton>
                  </SheetTrigger>
                  <SheetContent
                    side="bottom"
                    showCloseButton
                    className="max-h-[70dvh] overflow-y-auto rounded-none border-t-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] shadow-[0_-4px_0_0_var(--pixel-shadow)]"
                  >
                    <SheetTitle className="font-mono text-[10px] uppercase">
                      IR PARA QUESTÃO
                    </SheetTitle>
                    {questionNav}
                  </SheetContent>
                </Sheet>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
