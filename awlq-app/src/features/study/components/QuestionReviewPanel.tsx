"use client";

import { useEffect, useRef } from "react";
import {
  CircleCheck,
  CircleDashed,
  CircleX,
  Contrast,
  Flag,
  Loader2,
  TriangleAlert,
} from "lucide-react";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { RichText } from "@/components/rich-text/RichText";
import type { AnswerOutcome } from "@/lib/study-answer-utils";
import { cn } from "@/lib/utils";
import type { QuestionHighlight } from "@/lib/question-highlights";
import { paintHighlights } from "@/features/study/components/highlights/highlight-dom";
import { HighlightList } from "@/features/study/components/highlights/HighlightList";
import type { QuestionOption } from "@/lib/types";
import type { FlashcardSeed } from "@/features/retention/lib/flashcard-seed";
import { CreateFlashcardFromQuestion } from "@/features/retention/components/CreateFlashcardFromQuestion";

export type QuestionReviewOption = {
  option: QuestionOption;
  text: string;
  explanation: string;
  isCorrect: boolean;
  isSelected: boolean;
};

const outcomeConfig = {
  correct: { label: "CORRETA", icon: CircleCheck, color: "var(--pixel-outcome-correct)" },
  partial: { label: "PARCIAL", icon: Contrast, color: "var(--pixel-outcome-partial)" },
  wrong: { label: "ERRADA", icon: CircleX, color: "var(--pixel-outcome-wrong)" },
  unanswered: { label: "SEM RESPOSTA", icon: CircleDashed, color: "var(--pixel-outcome-none)" },
} satisfies Record<AnswerOutcome, { label: string; icon: typeof CircleCheck; color: string }>;

type QuestionReviewPanelProps = {
  outcome: AnswerOutcome;
  summary?: string;
  loading: boolean;
  loadingText?: string;
  options: QuestionReviewOption[];
  showExplanations?: boolean;
  questionStatement?: string;
  questionTypeLabel?: string;
  questionIndex?: number;
  questionCount?: number;
  topic?: string;
  markedForReview?: boolean;
  trustLinks?: boolean;
  removedFromBank?: boolean;
  hideQuestionContent?: boolean;
  readOnly?: boolean;
  failedExplanation?: boolean;
  onGenerateExplanation?: () => void;
  flashcardSeed?: FlashcardSeed;
  /** Destaques feitos durante a prova, só para leitura. */
  highlights?: QuestionHighlight[];
};

export function QuestionReviewPanel({
  outcome,
  summary,
  loading,
  loadingText = "Gerando explicação com IA…",
  options,
  showExplanations = true,
  questionStatement,
  questionTypeLabel,
  questionIndex,
  questionCount,
  topic,
  markedForReview,
  trustLinks = true,
  removedFromBank = false,
  hideQuestionContent = false,
  readOnly = false,
  failedExplanation = false,
  onGenerateExplanation,
  flashcardSeed,
  highlights,
}: QuestionReviewPanelProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      contentRef.current && highlights?.length
        ? paintHighlights(contentRef.current, highlights)
        : undefined,
    [highlights, questionStatement],
  );
  const config = outcomeConfig[outcome];
  const Icon = config.icon;
  const correctCount = options.filter((option) => option.isCorrect).length;
  const selectedCorrectCount = options.filter(
    (option) => option.isCorrect && option.isSelected,
  ).length;
  const label =
    outcome === "partial"
      ? `PARCIAL · ${selectedCorrectCount} DE ${correctCount} CERTAS`
      : config.label;
  const questionNumber =
    typeof questionIndex === "number" && typeof questionCount === "number"
      ? `Questão ${questionIndex} de ${questionCount}`
      : undefined;

  return (
    <PixelCard className="space-y-3 border-t-4" style={{ borderTopColor: config.color }}>
      <div className="flex flex-wrap items-start gap-2">
        <h2
          tabIndex={-1}
          className="flex min-w-0 flex-wrap items-center gap-2 font-mono text-[10px] uppercase text-[var(--pixel-text)]"
        >
          <Icon aria-hidden="true" size={16} style={{ color: config.color }} />
          <span>{label}</span>
          {questionNumber && <span className="sr-only">, {questionNumber}</span>}
        </h2>
        {questionNumber && (
          <p className="w-full font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">
            {questionNumber}
            {questionTypeLabel ? ` · ${questionTypeLabel}` : ""}
            {topic ? ` · ${topic}` : ""}
            {markedForReview && (
              <span className="ml-2 inline-flex items-center gap-1">
                <Flag aria-hidden="true" size={14} />
                <span className="sr-only">marcada para revisão</span>
              </span>
            )}
          </p>
        )}
        {!readOnly && (
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {failedExplanation && (
              <div className="flex items-center gap-2 text-[var(--pixel-primary)]">
                <TriangleAlert aria-hidden="true" size={16} />
                <span className="font-[var(--font-body)] text-sm">
                  Não foi possível gerar a explicação agora.
                </span>
                <PixelButton variant="ghost" className="min-h-11" onClick={onGenerateExplanation}>
                  Gerar explicação
                </PixelButton>
              </div>
            )}
            {flashcardSeed && (
              <CreateFlashcardFromQuestion
                seed={flashcardSeed}
                questionNumber={questionIndex === undefined ? undefined : questionIndex + 1}
                trustLinks={trustLinks}
              />
            )}
          </div>
        )}
      </div>

      <div ref={contentRef} className="space-y-3">
        {removedFromBank ? (
          <div className="space-y-2 border-2 border-dashed border-[var(--pixel-subtext)] bg-[var(--pixel-bg)] p-3">
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase">
              <TriangleAlert aria-hidden="true" size={16} />
              Questão removida
            </p>
            <p className="font-[var(--font-body)] text-sm">
              Esta questão foi removida do banco. O enunciado e as alternativas não podem ser
              exibidos com segurança.
            </p>
          </div>
        ) : (
          <>
            {!hideQuestionContent && questionStatement && (
              <div className="border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-3">
                <div
                  className="min-w-0 max-w-prose [overflow-wrap:anywhere] font-[var(--font-body)] text-base leading-relaxed"
                  data-highlight-field="statement"
                >
                  <RichText
                    text={questionStatement}
                    trustLinks={trustLinks}
                    showReferences={trustLinks}
                  />
                </div>
              </div>
            )}
            {summary && (
              <div className="border-2 border-[var(--pixel-border)] bg-[var(--pixel-muted)] px-3 py-2">
                <p className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">
                  Resumo da revisão
                </p>
                <div className="mt-1 min-w-0 max-w-prose [overflow-wrap:anywhere] font-[var(--font-body)] text-sm text-[var(--pixel-text)]">
                  <RichText text={summary} trustLinks={trustLinks} showReferences={trustLinks} />
                </div>
              </div>
            )}
            {loading && (
              <p
                role="status"
                className="inline-flex items-center gap-2 font-[var(--font-body)] text-xs text-[var(--pixel-subtext)]"
              >
                <Loader2 aria-hidden="true" size={16} className="animate-spin" />
                {loadingText}
              </p>
            )}
            <div className="space-y-2">
              {options.map((item) => {
                const stateColor = item.isCorrect
                  ? "var(--pixel-outcome-correct)"
                  : item.isSelected
                    ? "var(--pixel-outcome-wrong)"
                    : "var(--pixel-border)";
                const StateIcon = item.isCorrect ? CircleCheck : item.isSelected ? CircleX : null;
                const stateText = item.isSelected
                  ? item.isCorrect
                    ? "sua resposta, correta"
                    : "sua resposta, incorreta"
                  : item.isCorrect
                    ? "correta, não marcada"
                    : "";
                return (
                  <div
                    key={item.option}
                    className={cn(
                      "space-y-2 border-2 bg-[var(--pixel-bg)] px-3 py-3",
                      !item.isCorrect && !item.isSelected && "border-[var(--pixel-border)]",
                    )}
                    style={{
                      borderColor: stateColor,
                      borderStyle: item.isCorrect && !item.isSelected ? "dashed" : "solid",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="min-w-0 max-w-prose [overflow-wrap:anywhere] font-[var(--font-body)] text-sm leading-relaxed">
                        {StateIcon && (
                          <StateIcon
                            aria-hidden="true"
                            size={16}
                            className="mr-2 inline"
                            style={{ color: stateColor }}
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className="mr-2 font-mono text-xs text-[var(--pixel-subtext)]"
                        >
                          {item.option})
                        </span>
                        {!hideQuestionContent && (
                          <span data-highlight-field={item.option}>
                            <RichText inline text={item.text} trustLinks={trustLinks} />
                          </span>
                        )}
                        <span className="sr-only">{stateText}</span>
                      </p>
                      {(item.isCorrect || item.isSelected) && (
                        <div className="flex flex-wrap gap-1">
                          {item.isSelected && (
                            <span className="border-2 border-[var(--pixel-border)] px-1.5 py-0.5 font-mono text-[10px] uppercase">
                              Sua resposta
                            </span>
                          )}
                          {item.isCorrect && (
                            <span className="border-2 border-[var(--pixel-border)] px-1.5 py-0.5 font-mono text-[10px] uppercase">
                              {item.isSelected
                                ? "Correta"
                                : options.some((option) => option.isCorrect && option.isSelected)
                                  ? "Correta · faltou marcar"
                                  : "Correta"}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    {showExplanations && item.explanation && (
                      <div className="mt-2 min-w-0 max-w-prose [overflow-wrap:anywhere] font-[var(--font-body)] text-sm leading-relaxed text-[var(--pixel-text)]">
                        <RichText
                          text={item.explanation}
                          trustLinks={trustLinks}
                          showReferences={trustLinks}
                        />
                      </div>
                    )}
                    {!showExplanations && (
                      <p className="font-[var(--font-body)] text-xs text-[var(--pixel-subtext)]">
                        Explicação oculta.
                      </p>
                    )}
                  </div>
                );
              })}
              {!options.length && (
                <p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">
                  Não há alternativas para exibir nesta questão.
                </p>
              )}
            </div>
            {readOnly && !summary && !options.some((option) => option.explanation) && (
              <p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">
                Nenhuma explicação salva para esta questão.
              </p>
            )}
            {!readOnly && failedExplanation && (
              <p className="sr-only">Falha ao gerar explicação.</p>
            )}
            {highlights && <HighlightList highlights={highlights} />}
          </>
        )}
      </div>
    </PixelCard>
  );
}
