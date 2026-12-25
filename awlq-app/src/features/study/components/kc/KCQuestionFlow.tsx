"use client";

import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { QuestionReviewPanel } from "@/features/study/components/QuestionReviewPanel";
import { RichText } from "@/components/rich-text/RichText";
import { ReportQuestionModal } from "@/features/study/components/ReportQuestionModal";
import {
  ConfidenceSelector,
  AnswerConfidence,
} from "@/features/retention/components/ConfidenceSelector";
import { StudyAnswerMap, StudyExplanationResult } from "@/features/study";
import { normalizeAnswerValue, normalizeCorrectOptions } from "@/features/study/services";
import { ReportQuestionReason } from "@/features/study/services/study-api";
import { STUDY_OPTIONS } from "@/features/study/constants";
import { normalizeOptionText } from "@/lib/study-option-text";
import { QuestionOption, StudyQuestion } from "@/lib/types";
import { getAnswerOutcome } from "@/lib/study-answer-utils";

type ReviewOption = {
  option: QuestionOption;
  text: string;
  explanation: string;
  isCorrect: boolean;
  isSelected: boolean;
};

type Stats = {
  correct: number;
  wrong: number;
  answered: number;
  total: number;
};

type Props = {
  questions: StudyQuestion[];
  currentIndex: number;
  currentQuestion: StudyQuestion;
  answers: StudyAnswerMap;
  stats: Stats;
  submittedCurrent: boolean;
  submittingAnswer: boolean;
  loadingExplanation: boolean;
  isCurrentCorrect: boolean;
  currentExplanation: StudyExplanationResult | undefined;
  currentReviewOptions: ReviewOption[];
  flowError: string | null;
  reportMessage: string | null;
  reportModalOpen: boolean;
  reportSubmitting: boolean;
  /** Confidence already selected for the current question, or undefined if not yet chosen. */
  currentConfidence: AnswerConfidence | undefined;
  onAnswerChange: (questionId: string, value: QuestionOption | QuestionOption[]) => void;
  onSubmitAnswer: () => void;
  onNextQuestion: () => void;
  onFinishKC: () => void;
  onReroll: () => void;
  onOpenReport: () => void;
  onCloseReport: () => void;
  onSubmitReport: (input: { reason: ReportQuestionReason; description: string }) => Promise<void>;
  /** Called when the user selects a confidence level after answering. */
  onConfidenceSelect: (confidence: AnswerConfidence) => void;
};

const OPTIONS = STUDY_OPTIONS;

function toggleMultiAnswer(current: QuestionOption[], option: QuestionOption): QuestionOption[] {
  if (current.includes(option)) return current.filter((item) => item !== option).sort();
  return [...current, option].sort();
}

export function KCQuestionFlow({
  questions,
  currentIndex,
  currentQuestion,
  answers,
  stats,
  submittedCurrent,
  submittingAnswer,
  loadingExplanation,
  isCurrentCorrect,
  currentExplanation,
  currentReviewOptions,
  flowError,
  reportMessage,
  reportModalOpen,
  reportSubmitting,
  currentConfidence,
  onAnswerChange,
  onSubmitAnswer,
  onNextQuestion,
  onFinishKC,
  onReroll,
  onOpenReport,
  onCloseReport,
  onSubmitReport,
  onConfidenceSelect,
}: Props) {
  const selectedCount = normalizeAnswerValue(answers[currentQuestion.id]).length;
  const missingMultiOptions =
    currentQuestion.questionType === "multi"
      ? Math.max(0, normalizeCorrectOptions(currentQuestion).length - selectedCount)
      : 0;
  return (
    <>
      <PixelCard className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">
          Questão {currentIndex + 1}/{questions.length} · Acertos: {stats.correct} · Erros:{" "}
          {stats.wrong}
        </p>
        <PixelButton variant="ghost" onClick={onReroll}>
          Reiniciar
        </PixelButton>
      </PixelCard>

      <PixelCard className="space-y-4" data-study-session>
        <p className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">
          {currentQuestion.topic} · {currentQuestion.difficulty}
        </p>
        <div className="font-[var(--font-body)] text-base">
          <RichText text={currentQuestion.statement} />
        </div>
        {currentQuestion.questionType === "multi" && (
          <p className="font-[var(--font-body)] text-xs text-[var(--pixel-subtext)]">
            Questão múltipla: selecione todas as alternativas corretas.
          </p>
        )}

        <div className="grid gap-4">
          {OPTIONS.map((option) => {
            const optionText = normalizeOptionText(currentQuestion.options[option]);
            if (!optionText) return null;
            const selectedOptions = normalizeAnswerValue(answers[currentQuestion.id]);
            const checked = selectedOptions.includes(option);
            const correctOptions = normalizeCorrectOptions(currentQuestion);
            const isCorrectOption = submittedCurrent && correctOptions.includes(option);
            const isSelectedWrong = submittedCurrent && checked && !isCorrectOption;
            return (
              <label
                key={`${currentQuestion.id}-${option}`}
                className={`flex items-start gap-4 border-2 px-3 py-2 ${
                  isCorrectOption
                    ? "border-[#2ecc71] bg-green-900/35"
                    : isSelectedWrong
                      ? "border-[#e74c3c] bg-red-900/35"
                      : "border-[var(--pixel-border)] bg-[var(--pixel-bg)]"
                }`}
              >
                <input
                  type={currentQuestion.questionType === "multi" ? "checkbox" : "radio"}
                  name={currentQuestion.id}
                  value={option}
                  checked={checked}
                  onChange={() => {
                    const current = normalizeAnswerValue(answers[currentQuestion.id]);
                    const nextValue =
                      currentQuestion.questionType === "multi"
                        ? toggleMultiAnswer(current, option)
                        : option;
                    onAnswerChange(currentQuestion.id, nextValue);
                  }}
                  disabled={submittedCurrent}
                />
                <span className="font-[var(--font-body)] text-sm">
                  {option}) {optionText}
                </span>
              </label>
            );
          })}
        </div>

        {submittingAnswer && (
          <PixelCard className="border-[var(--pixel-primary)] bg-[var(--pixel-primary)]/10">
            <p className="inline-flex items-center gap-2 font-[var(--font-body)] text-sm">
              <span className="h-3 w-3 animate-spin rounded-full border border-current border-r-transparent" />
              Gerando explição da Questão...
            </p>
          </PixelCard>
        )}

        {submittedCurrent && (
          <QuestionReviewPanel
            outcome={getAnswerOutcome({
              questionType: currentQuestion.questionType,
              selectedOptions: normalizeAnswerValue(answers[currentQuestion.id]),
              correctOption: currentQuestion.correctOption,
              correctOptions: currentQuestion.correctOptions,
            })}
            summary={
              currentExplanation?.summary ?? "Analise das alternativas para reforcar o aprendizado."
            }
            loading={loadingExplanation}
            loadingText="Gerando auditoria detalhada com IA..."
            options={currentReviewOptions}
            questionStatement={currentQuestion.statement}
            hideQuestionContent
            questionIndex={currentIndex}
            questionCount={questions.length}
            topic={currentQuestion.topic}
            flashcardSeed={{
              questionId: currentQuestion.id,
              statement: currentQuestion.statement,
              correctOptionsText: currentReviewOptions
                .filter((item) => item.isCorrect)
                .map((item) => item.text),
              correctExplanation: currentReviewOptions.find((item) => item.isCorrect)?.explanation,
              topic: currentQuestion.topic,
            }}
          />
        )}

        {/* Confidence capture (RF-09, ADR-05): shown after answer is submitted,
            before advancing. Once selected, the selector is replaced by the chosen label. */}
        {submittedCurrent &&
          !loadingExplanation &&
          (currentConfidence ? (
            <p className="text-center font-mono text-[10px] text-[var(--pixel-subtext)]">
              Confiança registrada:{" "}
              <span className="text-[var(--pixel-accent)]">
                {currentConfidence === "high"
                  ? "Muito confiante"
                  : currentConfidence === "medium"
                    ? "Mais ou menos"
                    : "Chutei"}
              </span>
            </p>
          ) : (
            <ConfidenceSelector onSelect={onConfidenceSelect} />
          ))}

        {flowError && <p className="font-sans text-sm text-[var(--pixel-danger)]">{flowError}</p>}
        {reportMessage && (
          <p className="font-sans text-sm text-[var(--pixel-accent)]">{reportMessage}</p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <PixelButton variant="ghost" onClick={onOpenReport}>
            Denunciar questão
          </PixelButton>
          {!submittedCurrent ? (
            <PixelButton
              onClick={onSubmitAnswer}
              disabled={loadingExplanation || submittingAnswer || missingMultiOptions > 0}
            >
              {missingMultiOptions > 0
                ? `Falta${missingMultiOptions === 1 ? "" : "m"} marcar mais ${missingMultiOptions} ${missingMultiOptions === 1 ? "opção" : "opções"}`
                : submittingAnswer
                  ? "Gerando feedback..."
                  : "Enviar resposta"}
            </PixelButton>
          ) : currentIndex < questions.length - 1 ? (
            <PixelButton onClick={onNextQuestion}>Próxima</PixelButton>
          ) : (
            <PixelButton onClick={onFinishKC}>Finalizar KC</PixelButton>
          )}
        </div>
      </PixelCard>

      <ReportQuestionModal
        open={reportModalOpen}
        questionStatement={currentQuestion.statement}
        submitting={reportSubmitting}
        onClose={onCloseReport}
        onSubmit={onSubmitReport}
      />
    </>
  );
}
