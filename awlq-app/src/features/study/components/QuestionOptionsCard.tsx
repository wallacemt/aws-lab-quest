"use client";

import { ReactNode, useRef, type MouseEvent } from "react";
import { PixelCard } from "@/components/ui/pixel-card";
import { normalizeAnswerValue, normalizeCorrectOptions } from "@/features/study/services";
import { normalizeOptionText } from "@/lib/study-option-text";
import { RichText } from "@/components/rich-text/RichText";
import { HighlightTools } from "@/features/study/components/highlights/HighlightTools";
import type { QuestionHighlight } from "@/lib/question-highlights";
import { QuestionOption, StudyAnswerValue, StudyQuestionType } from "@/lib/types";

export type QuestionCardQuestion = {
  id: string;
  statement: string;
  questionType: StudyQuestionType;
  options: Partial<Record<QuestionOption, string | null | undefined>>;
  correctOption: QuestionOption;
  correctOptions: QuestionOption[];
};

const OPTION_KEYS: QuestionOption[] = ["A", "B", "C", "D", "E"];

function toggleMultiAnswer(current: QuestionOption[], option: QuestionOption): QuestionOption[] {
  if (current.includes(option)) return current.filter((item) => item !== option).sort();
  return [...current, option].sort();
}

type Props = {
  question: QuestionCardQuestion;
  answer: StudyAnswerValue | undefined;
  onSelect: (value: StudyAnswerValue) => void;
  submitted: boolean;
  disabled?: boolean;
  large?: boolean;
  questionLabel?: string;
  headerActions?: ReactNode;
  footer?: ReactNode;
  highlights?: QuestionHighlight[];
  /** Liga os destaques de trechos da questão. */
  onHighlightsChange?: (next: QuestionHighlight[]) => void;
};

const NO_HIGHLIGHTS: QuestionHighlight[] = [];

/** Soltar o mouse depois de selecionar texto não pode marcar a alternativa. */
function keepSelection(event: MouseEvent<HTMLLabelElement>) {
  if (event.target instanceof HTMLInputElement) return;
  const selection = window.getSelection();
  if (
    selection &&
    !selection.isCollapsed &&
    selection.getRangeAt(0).intersectsNode(event.currentTarget)
  ) {
    event.preventDefault();
  }
}

/** Shared question renderer used by Simulado and Sprint: statement, options, post-submit reveal. */
export function QuestionOptionsCard({
  question,
  answer,
  onSelect,
  submitted,
  disabled,
  large = false,
  questionLabel,
  headerActions,
  footer,
  highlights = NO_HIGHLIGHTS,
  onHighlightsChange,
}: Props) {
  const contentRef = useRef<HTMLDivElement>(null);
  const selectedOptions = normalizeAnswerValue(answer);
  const correctOptions = normalizeCorrectOptions(question);

  function handleChange(option: QuestionOption) {
    if (submitted || disabled) return;
    const nextValue =
      question.questionType === "multi" ? toggleMultiAnswer(selectedOptions, option) : option;
    onSelect(nextValue);
  }

  return (
    <PixelCard className="space-y-4" data-study-session>
      {(questionLabel || headerActions) && (
        <div className="flex items-start justify-between gap-2">
          {questionLabel && (
            <p className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">
              {questionLabel}
            </p>
          )}
          {headerActions && <div className="flex items-center gap-2">{headerActions}</div>}
        </div>
      )}

      <div ref={contentRef} className="space-y-4">
        <div
          data-highlight-field="statement"
          className={`min-w-0 max-w-prose [overflow-wrap:anywhere] font-[var(--font-body)] leading-relaxed ${large ? "text-lg" : "text-base"}`}
        >
          <RichText text={question.statement} />
        </div>
        {question.questionType === "multi" && (
          <p className="font-[var(--font-body)] text-xs text-[var(--pixel-subtext)]">
            Questão múltipla: selecione todas as alternativas corretas.
          </p>
        )}

        <div className="grid gap-4">
          {OPTION_KEYS.map((option) => {
            const text = normalizeOptionText(question.options[option]);
            if (!text) return null;
            const isCorrectOption = submitted && correctOptions.includes(option);
            const isSelectedWrong =
              submitted && selectedOptions.includes(option) && !isCorrectOption;
            return (
              <label
                key={`${question.id}-${option}`}
                onClick={keepSelection}
                className={`flex min-w-0 items-start gap-3 rounded-2xl border-2 px-4 py-3 transition-colors ${submitted || disabled ? "" : "cursor-pointer hover:border-[var(--pixel-primary)]"} ${
                  isCorrectOption
                    ? "border-[#2ecc71] bg-green-900/35"
                    : isSelectedWrong
                      ? "border-[#e74c3c] bg-red-900/35"
                      : selectedOptions.includes(option)
                        ? "border-[var(--pixel-primary)] bg-[var(--pixel-muted)]"
                        : "border-[var(--pixel-border)] bg-[var(--pixel-bg)]"
                }`}
              >
                <input
                  className="mt-1 size-4 shrink-0 accent-[var(--pixel-primary)]"
                  type={question.questionType === "multi" ? "checkbox" : "radio"}
                  name={question.id}
                  checked={selectedOptions.includes(option)}
                  onChange={() => handleChange(option)}
                  disabled={submitted || disabled}
                />
                <span
                  className={`min-w-0 max-w-prose break-words font-[var(--font-body)] text-base`}
                >
                  {option}){" "}
                  <span data-highlight-field={option}>
                    <RichText inline text={text} />
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {onHighlightsChange && (
        <HighlightTools
          key={question.id}
          rootRef={contentRef}
          highlights={highlights}
          onChange={onHighlightsChange}
        />
      )}

      {footer}
    </PixelCard>
  );
}
