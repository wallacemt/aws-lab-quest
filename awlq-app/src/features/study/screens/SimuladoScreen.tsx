"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import { PixelCard } from "@/components/ui/pixel-card";
import { StudyAnswerMap, StudyExplanationResult } from "@/features/study";
import { SimuladoExamFlow } from "@/features/study/components/simulado/SimuladoExamFlow";
import { SimuladoExamGuide } from "@/features/study/components/simulado/SimuladoExamGuide";
import { SimuladoPacksGrid } from "@/features/study/components/simulado/SimuladoPacksGrid";
import { SimuladoResultOverview } from "@/features/study/components/simulado/SimuladoResultOverview";
import { SimuladoResumeModal } from "@/features/study/components/simulado/SimuladoResumeModal";
import type { SimuladoConfig } from "@/features/study/components/SimuladoStartForm";
import { SimuladoContext } from "@/features/study/context/SimuladoContext";
import type { WeakServiceMetric } from "@/features/study/context/SimuladoContext";
import { AnswerConfidence } from "@/features/retention/components/ConfidenceSelector";
import {
  createSimuladoQuestionsFromPack,
  createStudyExplanation,
  fetchSimuladoExamGuide,
  fetchWeakServices,
  isAnswerCorrect,
  normalizeAnswerValue,
  normalizeCorrectOptions,
  reportStudyQuestion,
  saveStudyHistory,
  saveStudyHistoryExplanation,
} from "@/features/study/services";
import { useProgressNotifications } from "@/features/study/components/notifications/useProgressNotifications";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useSimulatedExam } from "@/hooks/useSimulatedExam";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { getTaskXpByDifficulty } from "@/lib/levels";
import { normalizeOptionText } from "@/lib/study-option-text";
import type { QuestionHighlight } from "@/lib/question-highlights";
import {
  STORAGE_KEYS,
  safeLocalStorageGet,
  safeLocalStorageRemove,
  safeLocalStorageSet,
} from "@/lib/storage";
import { SimuladoDraft, StudyQuestion, TaskDifficulty } from "@/lib/types";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FeatureHelpButton } from "@/components/ui/feature-help-button";
import { GAP_TOP_N, OPTIONS, ScoreOverviewData, SimuladoPackListItem } from "@/types/questions";
import {
  buildScoreOverview,
  buildTopicPerformance,
  formatTime,
  hasSubstantialStaticExplanation,
  playAlarmBeep,
  playSuccessSound,
  triggerConfetti,
} from "@/features/utils/funcs/simulado-utils";

export function SimuladoScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    hydrated,
    isActive,
    isPaused,
    remainingSeconds,
    session,
    draft: persistedDraft,
    setDraft: setPersistedDraft,
    startSession,
    submitSession,
    clearSession,
    pauseSession,
    resumeSession,
  } = useSimulatedExam();
  const { profile, refreshTotalXp } = useUserProfile();
  const { requireAuth } = useRequireAuth();
  const notifyProgress = useProgressNotifications();
  const [questions, setQuestions] = useState<StudyQuestion[]>([]);
  const [answers, setAnswers] = useState<StudyAnswerMap>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeSpentByQuestion, setTimeSpentByQuestion] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [reviewByQuestion, setReviewByQuestion] = useState<Record<string, StudyExplanationResult>>(
    {},
  );
  const [loadingReviewByQuestion, setLoadingReviewByQuestion] = useState<Record<string, boolean>>(
    {},
  );
  const [error, setError] = useState<string | null>(null);

  const [examGuideInfo, setExamGuideInfo] = useState<{
    markdown: string;
    preview: string;
    highlights: string[];
    totalChars: number;
  } | null>(null);
  const [loadingExamGuide, setLoadingExamGuide] = useState(false);
  const [examGuideError, setExamGuideError] = useState<string | null>(null);
  const [historicalWeakServices, setHistoricalWeakServices] = useState<WeakServiceMetric[]>([]);
  const [loadingWeakServices, setLoadingWeakServices] = useState(false);
  const [scoreOverview, setScoreOverview] = useState<ScoreOverviewData | null>(null);
  const [showScoreOverview, setShowScoreOverview] = useState(false);
  const [mockScoreOverview, setMockScoreOverview] = useState<ScoreOverviewData | null>(null);
  const [savedHistoryId, setSavedHistoryId] = useState<string | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportMessage, setReportMessage] = useState<string | null>(null);
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(new Set());
  const [highlightsByQuestion, setHighlightsByQuestion] = useState<
    Record<string, QuestionHighlight[]>
  >({});
  const [confirmedAnswers, setConfirmedAnswers] = useState<Set<string>>(new Set());
  // Confidence rating per question, captured via a non-blocking prompt on "Proxima"/"Enviar"
  // (RF-09, ADR-05) — feeds the false-belief-aggregator worker same as the KC flow.
  const [confidenceByQuestion, setConfidenceByQuestion] = useState<
    Record<string, AnswerConfidence>
  >({});
  const [showPreSubmitSummary, setShowPreSubmitSummary] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [motivationalMessage, setMotivationalMessage] = useState<string | null>(null);
  const [loadingMotivationalMessage, setLoadingMotivationalMessage] = useState(false);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [resumeDraft, setResumeDraft] = useState<SimuladoDraft | null>(null);

  const [activeTab, setActiveTab] = useState<"examGuide" | "simulados">("simulados");
  const [packs, setPacks] = useState<SimuladoPackListItem[]>([]);
  const [packsLoading, setPacksLoading] = useState(false);
  const [packsFilter, setPacksFilter] = useState<"all" | "todo" | "done" | "skill-builder">("all");
  const [packsDifficultyFilter, setPacksDifficultyFilter] = useState<
    "all" | "easy" | "medium" | "hard" | "boss"
  >("all");
  const [packsRefreshKey, setPacksRefreshKey] = useState(0);
  const [packsSearch, setPacksSearch] = useState("");
  const [packsSort, setPacksSort] = useState<"newest" | "oldest" | "name_az" | "score_desc">(
    "newest",
  );
  const { value: packsView, setValue: setPacksView } = useLocalStorage<"grid" | "list">(
    STORAGE_KEYS.simuladoPacksView,
    "grid",
  );
  const [certInfo, setCertInfo] = useState<{
    code: string;
    name: string;
    passingScorePercent: number;
  } | null>(null);
  const [certifications, setCertifications] = useState<
    { id: string; code: string; name: string }[]
  >([]);
  const [guestCertCode, setGuestCertCode] = useState("");
  const effectiveCertCode = profile.certificationPresetCode?.trim() || guestCertCode;
  const deepLinkPackId = searchParams.get("packId");
  const handledDeepLinkRef = useRef<string | null>(null);
  const [currentPackId, setCurrentPackId] = useState<string | null>(null);
  const [currentPackName, setCurrentPackName] = useState<string | null>(null);
  const [expandedPackHistory, setExpandedPackHistory] = useState<string | null>(null);
  const [shareMessage, setShareMessage] = useState<string | null>(null);

  const confettiFiredRef = useRef(false);
  const prevRemainingRef = useRef(remainingSeconds);
  const inExamFlow = isActive && questions.length > 0 && !submitted;
  const inReviewFlow = submitted && questions.length > 0;
  const currentQuestion = questions[currentIndex] ?? null;
  const questionEnteredAtRef = useRef(Date.now());
  const lastPausedRef = useRef(isPaused);

  useEffect(() => {
    const now = Date.now();
    if (inExamFlow && !isPaused && lastPausedRef.current) questionEnteredAtRef.current = now;
    if (!inExamFlow) questionEnteredAtRef.current = now;
    lastPausedRef.current = isPaused;
  }, [inExamFlow, isPaused]);

  function recordCurrentQuestionTime() {
    if (!currentQuestion || isPaused) return;
    const elapsed = Math.max(0, Math.floor((Date.now() - questionEnteredAtRef.current) / 1000));
    setTimeSpentByQuestion((previous) => ({
      ...previous,
      [currentQuestion.id]: (previous[currentQuestion.id] ?? 0) + elapsed,
    }));
    questionEnteredAtRef.current = Date.now();
  }

  const answeredCount = useMemo(
    () =>
      questions.filter((question) => normalizeAnswerValue(answers[question.id]).length > 0).length,
    [answers, questions],
  );
  const timerLabel = useMemo(() => formatTime(remainingSeconds), [remainingSeconds]);
  const weakServicesCurrentExam = useMemo<WeakServiceMetric[]>(() => {
    if (questions.length === 0) {
      return [];
    }

    const byTopic = new Map<string, WeakServiceMetric>();
    for (const question of questions) {
      const topic = question.topic?.trim() || "OUTROS";
      const key = topic.toUpperCase();
      const selectedAnswer = answers[question.id];
      const current =
        byTopic.get(key) ??
        ({
          topic,
          attempts: 0,
          errors: 0,
          correct: 0,
          errorRate: 0,
        } as WeakServiceMetric);

      current.attempts += 1;
      if (
        isAnswerCorrect({
          questionType: question.questionType,
          answer: selectedAnswer,
          correctOption: question.correctOption,
          correctOptions: question.correctOptions,
        })
      ) {
        current.correct += 1;
      } else {
        current.errors += 1;
      }

      byTopic.set(key, current);
    }

    return Array.from(byTopic.values())
      .map((item) => ({
        ...item,
        errorRate: item.attempts > 0 ? Math.round((item.errors / item.attempts) * 100) : 0,
      }))
      .filter((item) => item.errors > 0)
      .sort((a, b) => {
        if (b.errorRate !== a.errorRate) {
          return b.errorRate - a.errorRate;
        }
        if (b.errors !== a.errors) {
          return b.errors - a.errors;
        }
        return b.attempts - a.attempts;
      });
  }, [answers, questions]);

  const currentReview = currentQuestion ? reviewByQuestion[currentQuestion.id] : undefined;
  const consentScope = profile.certificationPresetCode?.trim() || "default";

  useEffect(() => {
    const stored = safeLocalStorageGet<string>(STORAGE_KEYS.guestCertificationCode, "");
    setGuestCertCode(stored);
    fetch("/api/certifications", { cache: "no-store" })
      .then(async (response) => {
        if (response.ok) setCertifications((await response.json()).certifications ?? []);
      })
      .catch(() => {});
  }, []);

  const strongestGapTopics = useMemo(() => {
    const source =
      historicalWeakServices.length > 0 ? historicalWeakServices : weakServicesCurrentExam;
    return source
      .map((item) => item.topic.trim())
      .filter(Boolean)
      .slice(0, 3);
  }, [historicalWeakServices, weakServicesCurrentExam]);
  const allQuestionsAnswered = answeredCount === questions.length && questions.length > 0;
  const activeOverview = showScoreOverview ? (mockScoreOverview ?? scoreOverview) : null;
  const currentReviewOptions = useMemo(() => {
    if (!currentQuestion) {
      return [];
    }

    const selectedOptions = normalizeAnswerValue(answers[currentQuestion.id]);
    const correctOptions = normalizeCorrectOptions(currentQuestion);

    return OPTIONS.map((option) => {
      const text = normalizeOptionText(currentQuestion.options[option]);
      if (!text) {
        return null;
      }

      return {
        option,
        text,
        explanation:
          currentReview?.options[option] ??
          currentQuestion.explanations[option] ??
          "Sem explicação adicional.",
        isCorrect: correctOptions.includes(option),
        isSelected: selectedOptions.includes(option),
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }, [answers, currentQuestion, currentReview]);

  function toTopicCode(topic: string): string {
    const cleaned = topic
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .trim();
    return cleaned || topic.toUpperCase();
  }

  function buildGapLabSeed(topics: string[]): string {
    const heading = `Revisão focada nos gaps do simulado (${session?.certificationCode ?? "AWS"})`;
    const bullets = topics.map((topic, index) => `${index + 1}. ${topic}`).join("\n");
    return [
      heading,
      "",
      "Objetivo:",
      "Criar um laboratorio unico para reforcar os topicos abaixo com tarefas praticas e verificaveis:",
      bullets,
      "",
      "Requisitos:",
      "- Incluir comandos/acoes em AWS Console e/ou CLI",
      "- Incluir checkpoints de validacao por topico",
      "- Finalizar com checklist de consolidacao",
    ].join("\n");
  }

  useEffect(() => {
    if (!hydrated || isActive || loading) return;

    const pending = safeLocalStorageGet<{ packId: string; config: SimuladoConfig } | null>(
      STORAGE_KEYS.simuladoPendingStart,
      null,
    );
    if (!pending) return;

    safeLocalStorageRemove(STORAGE_KEYS.simuladoPendingStart);
    void handleStartFromPack(pending.packId, pending.config);
  }, [hydrated, isActive, loading]);

  useEffect(() => {
    if (!hydrated) return;

    if (isActive && questions.length === 0 && !submitted && !loading) {
      const draft =
        persistedDraft ??
        safeLocalStorageGet<SimuladoDraft | null>(STORAGE_KEYS.simuladoDraft, null);
      if (draft && session && draft.sessionId === session.id && draft.questions.length > 0) {
        setResumeDraft(draft);
        setShowResumeModal(true);
        return;
      }
      clearSession();
      setError(
        "Sessão anterior de simulado expirada ou incompleta. Inicie um novo simulado para continuar.",
      );
    }
  }, [
    clearSession,
    hydrated,
    isActive,
    loading,
    questions.length,
    session,
    submitted,
    persistedDraft,
  ]);

  useEffect(() => {
    if (!hydrated || inExamFlow || inReviewFlow) {
      return;
    }

    let cancelled = false;

    async function loadExamGuide() {
      setLoadingExamGuide(true);
      setExamGuideError(null);

      try {
        const payload = await fetchSimuladoExamGuide();
        if (!cancelled) {
          setExamGuideInfo(payload.examGuide);
        }
      } catch (requestError) {
        if (!cancelled) {
          setExamGuideInfo(null);
          setExamGuideError(
            requestError instanceof Error
              ? requestError.message
              : "Não foi possível carregar o Exam Guide.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingExamGuide(false);
        }
      }
    }

    void loadExamGuide();

    return () => {
      cancelled = true;
    };
  }, [hydrated, inExamFlow, inReviewFlow, consentScope]);

  useEffect(() => {
    if (!hydrated || inExamFlow || inReviewFlow) return;
    let cancelled = false;

    async function loadPacks() {
      setPacksLoading(true);
      try {
        const certQuery = effectiveCertCode
          ? `&certCode=${encodeURIComponent(effectiveCertCode)}`
          : "";
        const res = await fetch(`/api/study/simulado-packs?filter=${packsFilter}${certQuery}`);
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as {
          packs: SimuladoPackListItem[];
          certificationCode: string | null;
          certificationName: string | null;
          passingScorePercent: number | null;
        };
        if (!cancelled) {
          setPacks(json.packs ?? []);
          if (json.certificationCode) {
            setCertInfo({
              code: json.certificationCode,
              name: json.certificationName ?? json.certificationCode,
              passingScorePercent: json.passingScorePercent ?? 70,
            });
          }
        }
      } catch {
        // non-fatal
      } finally {
        if (!cancelled) setPacksLoading(false);
      }
    }

    void loadPacks();
    return () => {
      cancelled = true;
    };
  }, [hydrated, inExamFlow, inReviewFlow, packsFilter, packsRefreshKey, effectiveCertCode]);

  useEffect(() => {
    if (
      !deepLinkPackId ||
      !packs.length ||
      isActive ||
      handledDeepLinkRef.current === deepLinkPackId
    )
      return;
    const pack = packs.find((item) => item.id === deepLinkPackId);
    if (pack) {
      handledDeepLinkRef.current = deepLinkPackId;
      handleOpenPackConfig(pack.id, pack.name);
    }
  }, [deepLinkPackId, packs, isActive]);

  useEffect(() => {
    if (
      session?.timerMode === "COUNTDOWN_LOCK" &&
      prevRemainingRef.current > 0 &&
      remainingSeconds <= 0 &&
      inExamFlow
    ) {
      playAlarmBeep();
      void handleSubmitExam();
    }
    prevRemainingRef.current = remainingSeconds;
  });

  // Fire the celebration once the passing-score overview is actually on screen,
  // not when the submit click happens — the "calculando resultado" loading
  // state sits in between and was swallowing the confetti/sound before.
  useEffect(() => {
    const passed =
      !!activeOverview && activeOverview.points >= activeOverview.minimumCertificationPoints;
    if (activeOverview && passed && !confettiFiredRef.current) {
      confettiFiredRef.current = true;
      playSuccessSound();
      void triggerConfetti();
    }
    if (!activeOverview) {
      confettiFiredRef.current = false;
    }
  }, [activeOverview]);

  useEffect(() => {
    if (!reportMessage) return;
    const timer = setTimeout(() => setReportMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [reportMessage]);

  // Auto-save draft whenever exam state changes
  useEffect(() => {
    if (!inExamFlow || questions.length === 0 || !session) return;
    const draft: SimuladoDraft = {
      sessionId: session.id,
      packId: currentPackId,
      packName: currentPackName,
      questions,
      answers,
      currentIndex,
      markedForReview: Array.from(markedForReview),
      highlights: highlightsByQuestion,
    };
    safeLocalStorageSet(STORAGE_KEYS.simuladoDraft, draft);
    const timeout = window.setTimeout(() => setPersistedDraft(draft), 400);
    return () => window.clearTimeout(timeout);
  }, [
    inExamFlow,
    questions,
    answers,
    currentIndex,
    markedForReview,
    highlightsByQuestion,
    session,
    currentPackId,
    currentPackName,
    setPersistedDraft,
  ]);

  // Auto-pause when tab goes hidden (crash / browser close recovery)
  useEffect(() => {
    if (!inExamFlow) return;
    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        recordCurrentQuestionTime();
        pauseSession();
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [inExamFlow, pauseSession]);

  async function handleStartDevTest() {
    setError(null);
    safeLocalStorageRemove(STORAGE_KEYS.simuladoDraft);
    setShowResumeModal(false);
    setResumeDraft(null);

    const devQuestion: StudyQuestion = {
      id: "dev-test-001",
      statement:
        "[MODO DEV] Qual serviço AWS é usado para armazenamento de objetos escalável e durável com 99,999999999% de durabilidade?",
      certificationCode: "DEV",
      topic: "S3",
      difficulty: "easy",
      questionType: "single",
      options: {
        A: "Amazon EC2 (Elastic Compute Cloud)",
        B: "Amazon S3 (Simple Storage Service)",
        C: "Amazon RDS (Relational Database Service)",
        D: "AWS Lambda",
        E: "",
      },
      correctOption: "B",
      correctOptions: ["B"],
      explanations: {
        A: "EC2 é um serviço de computação em nuvem, não armazenamento de objetos.",
        B: "S3 é o serviço de armazenamento de objetos da AWS, altamente escalável e durável.",
        C: "RDS é um banco de dados relacional gerenciado.",
        D: "Lambda é um serviço de computação serverless.",
        E: "",
      },
      optionMapping: {
        displayToOriginal: { A: "A", B: "B", C: "C", D: "D", E: "E" },
        originalToDisplay: { A: "A", B: "B", C: "C", D: "D", E: "E" },
      },
    };

    setQuestions([devQuestion]);
    setAnswers({});
    setCurrentIndex(0);
    setTimeSpentByQuestion({});
    setSubmitted(false);
    setSavedHistoryId(null);
    setReviewByQuestion({});
    setLoadingReviewByQuestion({});
    setExamGuideInfo(null);
    setHistoricalWeakServices([]);
    setScoreOverview(null);
    setShowScoreOverview(false);
    setMotivationalMessage(null);
    setLoadingMotivationalMessage(false);
    setMarkedForReview(new Set());
    setHighlightsByQuestion({});
    setConfirmedAnswers(new Set());
    setShowPreSubmitSummary(false);
    confettiFiredRef.current = false;
    startSession("DEV", 4 / 60);
  }

  async function handleStartFromPack(packId: string, config: SimuladoConfig) {
    if (!requireAuth()) return;
    setError(null);
    setHistoricalWeakServices([]);
    safeLocalStorageRemove(STORAGE_KEYS.simuladoDraft);
    setShowResumeModal(false);
    setResumeDraft(null);
    confettiFiredRef.current = false;
    setLoading(true);

    try {
      const data = await createSimuladoQuestionsFromPack(packId);
      setCurrentPackId(data.packId);
      setCurrentPackName(data.packName);
      setQuestions(data.questions);
      setAnswers({});
      setCurrentIndex(0);
      setTimeSpentByQuestion({});
      setMarkedForReview(new Set());
      setHighlightsByQuestion({});
      setConfirmedAnswers(new Set());
      setSubmitted(false);
      setSavedHistoryId(null);
      setReviewByQuestion({});
      setLoadingReviewByQuestion({});
      setExamGuideInfo(data.examGuide ?? null);
      const minutes = config.timerMinutes ?? data.examMinutes ?? 90;
      startSession(data.certificationCode, config.timerMode === "COUNTDOWN_LOCK" ? minutes : 0, {
        timerMode: config.timerMode,
        examStyle: config.examStyle,
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Erro ao iniciar simulado.");
    } finally {
      setLoading(false);
    }
  }

  function handleOpenPackConfig(packId: string, packName: string, examMinutes = 90) {
    router.push(
      `/simulado/configurar?packId=${encodeURIComponent(packId)}&packName=${encodeURIComponent(packName)}&examMinutes=${examMinutes}`,
    );
  }

  async function handleSharePack(packId: string): Promise<boolean> {
    const url = `${window.location.origin}/share/simulado/${encodeURIComponent(packId)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Simulado AWS Lab Quest", url });
        setShareMessage("Link compartilhado!");
      } else {
        await navigator.clipboard.writeText(url);
        setShareMessage("Link copiado!");
      }
      window.setTimeout(() => setShareMessage(null), 2500);
      return true;
    } catch {
      setShareMessage("Não foi possível compartilhar o link.");
      window.setTimeout(() => setShareMessage(null), 2500);
      return false;
    }
  }

  async function fetchReviewForQuestion(
    question: StudyQuestion,
    answer: StudyAnswerMap[string],
    historyId?: string | null,
  ) {
    if (reviewByQuestion[question.id] || loadingReviewByQuestion[question.id]) {
      return;
    }

    const normalized = normalizeAnswerValue(answer);

    const staticCorrectExplanation = question.explanations[question.correctOption]?.trim() ?? "";
    if (hasSubstantialStaticExplanation(staticCorrectExplanation)) {
      const nextReview: StudyExplanationResult = {
        // Treat a substantial correct-answer explanation as a complete static review.
        summary: staticCorrectExplanation,
        options: question.explanations,
      };
      setReviewByQuestion((prev) => ({ ...prev, [question.id]: nextReview }));
      return;
    }

    setLoadingReviewByQuestion((prev) => ({ ...prev, [question.id]: true }));

    try {
      const explanation = await createStudyExplanation({
        questionId: question.id,
        selectedOption: normalized[0] ?? question.correctOption,
        selectedOptions: question.questionType === "multi" ? normalized : undefined,
        optionMapping: question.optionMapping,
      });

      const nextReview: StudyExplanationResult = {
        summary: explanation.summary,
        options: explanation.options,
      };
      setReviewByQuestion((prev) => ({
        ...prev,
        [question.id]: nextReview,
      }));

      if (historyId) {
        try {
          await saveStudyHistoryExplanation({
            historyId,
            questionId: question.id,
            explanationSummary: nextReview.summary,
            explanations: nextReview.options,
          });
        } catch {
          // Best effort to persist review in session history.
        }
      }
    } catch {
      const nextReview: StudyExplanationResult = {
        summary: "Revisão local baseada no gabarito da questão.",
        options: question.explanations,
      };

      setReviewByQuestion((prev) => ({
        ...prev,
        [question.id]: nextReview,
      }));

      if (historyId) {
        try {
          await saveStudyHistoryExplanation({
            historyId,
            questionId: question.id,
            explanationSummary: nextReview.summary,
            explanations: nextReview.options,
          });
        } catch {
          // Best effort to persist review in session history.
        }
      }
    } finally {
      setLoadingReviewByQuestion((prev) => ({ ...prev, [question.id]: false }));
    }
  }

  async function submitQuestionReport(input: {
    reason:
      | "INCORRECT_ANSWER"
      | "UNCLEAR_STATEMENT"
      | "MISSING_CONTEXT"
      | "GRAMMAR_TYPO"
      | "DUPLICATE"
      | "QUALITY_ISSUE"
      | "OTHER";
    description: string;
  }) {
    if (!currentQuestion) {
      return;
    }

    setReportMessage(null);
    setReportSubmitting(true);

    try {
      await reportStudyQuestion({
        questionId: currentQuestion.id,
        reason: input.reason,
        description: input.description,
      });
      setReportMessage(
        "Denúncia enviada com sucesso. Obrigado por ajudar a melhorar o banco de questões.",
      );
    } finally {
      setReportSubmitting(false);
    }
  }

  async function handleSubmitExam() {
    if (!session || questions.length === 0) {
      return;
    }

    recordCurrentQuestionTime();
    setCalculating(true);
    setShowPreSubmitSummary(false);

    const totalQuestions = questions.length;
    const correctAnswers = questions.filter((question) => {
      return isAnswerCorrect({
        questionType: question.questionType,
        answer: answers[question.id],
        correctOption: question.correctOption,
        correctOptions: question.correctOptions,
      });
    }).length;
    const scorePercent = Math.round((correctAnswers / totalQuestions) * 100);
    const difficultyWeight = Math.round(
      ["easy", "medium", "hard"].reduce(
        (sum, difficulty) => sum + getTaskXpByDifficulty(difficulty as TaskDifficulty),
        0,
      ) / ["easy", "medium", "hard"].length,
    );
    const gainedXp = Math.max(30, Math.round(difficultyWeight / 4)) * correctAnswers;
    const passingScorePercent = certInfo?.passingScorePercent ?? 70;
    const passed = correctAnswers / totalQuestions >= passingScorePercent / 100;

    const totalDurationSeconds = Math.max(
      0,
      Math.floor(
        (new Date(session.endsAt).getTime() - new Date(session.startedAt).getTime()) / 1000,
      ),
    );
    const usedDurationSeconds =
      session.timerMode === "COUNTUP_FREE"
        ? Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000))
        : session.timerMode === "NONE"
          ? 0
          : Math.max(0, totalDurationSeconds - remainingSeconds);

    safeLocalStorageRemove(STORAGE_KEYS.simuladoDraft);
    submitSession();
    clearSession();

    let historySaved = false;
    let savedHistoryIdValue: string | null = null;
    let savedMotivationalMessage: string | null = null;
    try {
      const saveResult = await saveStudyHistory({
        sessionType: "SIMULADO",
        // SimuladoPack.name already includes the "Simulado" prefix (e.g. "Simulado Neo").
        title: currentPackName ?? `Simulado ${session.certificationCode}`,
        certificationCode: session.certificationCode,
        gainedXp,
        scorePercent,
        correctAnswers,
        totalQuestions,
        durationSeconds: usedDurationSeconds,
        packId: currentPackId,
        answersSnapshot: questions.map((question) => ({
          questionId: question.id,
          statement: question.statement,
          questionType: question.questionType,
          selectedOption: normalizeAnswerValue(answers[question.id])[0] ?? "-",
          selectedOptions: normalizeAnswerValue(answers[question.id]),
          correctOption: question.correctOption,
          correctOptions: normalizeCorrectOptions(question),
          correct: isAnswerCorrect({
            questionType: question.questionType,
            answer: answers[question.id],
            correctOption: question.correctOption,
            correctOptions: question.correctOptions,
          }),
          // Confidence snapshot for the false-belief-aggregator worker (RF-09, ADR-05).
          confidence: confidenceByQuestion[question.id] ?? null,
          markedForReview: markedForReview.has(question.id),
          highlights: highlightsByQuestion[question.id],
          timeSpentSeconds:
            (timeSpentByQuestion[question.id] ?? 0) +
            (question.id === currentQuestion?.id && !isPaused
              ? Math.max(0, Math.floor((Date.now() - questionEnteredAtRef.current) / 1000))
              : 0),
          options: question.options,
          optionMapping: question.optionMapping,
          explanationSummary: reviewByQuestion[question.id]?.summary,
          explanations: {
            A:
              reviewByQuestion[question.id]?.options.A ??
              question.explanations.A ??
              "Sem explicação.",
            B:
              reviewByQuestion[question.id]?.options.B ??
              question.explanations.B ??
              "Sem explicação.",
            C:
              reviewByQuestion[question.id]?.options.C ??
              question.explanations.C ??
              "Sem explicação.",
            D:
              reviewByQuestion[question.id]?.options.D ??
              question.explanations.D ??
              "Sem explicação.",
            E:
              reviewByQuestion[question.id]?.options.E ??
              question.explanations.E ??
              "Não aplicável.",
          },
        })),
      });

      historySaved = saveResult.ok;
      savedHistoryIdValue = saveResult.itemId ?? null;
      savedMotivationalMessage = saveResult.resultSummary?.motivationalMessage ?? null;
      setSavedHistoryId(savedHistoryIdValue);

      if (historySaved) {
        await refreshTotalXp();
        if (saveResult.prevXp != null && saveResult.newXp != null) {
          notifyProgress({
            prevXp: saveResult.prevXp,
            newXp: saveResult.newXp,
            newAchievements: saveResult.newAchievements ?? [],
          });
        }
      }
    } catch {
      historySaved = false;
      savedHistoryIdValue = null;
      setSavedHistoryId(null);
    }

    setSubmitted(true);
    setShowPreSubmitSummary(false);
    setCurrentIndex(0);
    const performance = buildTopicPerformance(questions, answers);
    const overview = buildScoreOverview(
      correctAnswers,
      totalQuestions,
      performance,
      passingScorePercent,
    );
    setScoreOverview(overview);
    setShowScoreOverview(true);
    setCalculating(false);

    setMotivationalMessage(
      savedMotivationalMessage ??
        (passed
          ? "Excelente trabalho! Sua dedicação está valendo a pena. Continue praticando para a certificação. Nós acreditamos em você!"
          : "Não desanime! Cada simulado te deixa mais preparado. Analise seus pontos fracos e continue praticando. Eu acredito em você!"),
    );
    setLoadingMotivationalMessage(false);

    setLoadingWeakServices(true);
    try {
      const weakServices = await fetchWeakServices({ take: GAP_TOP_N, sample: 35 });
      setHistoricalWeakServices(
        weakServices.map((item) => ({
          topic: item.serviceCode || item.topic,
          attempts: item.attempts,
          errors: item.errors,
          correct: item.correct,
          errorRate: item.errorRate,
        })),
      );
    } catch {
      setHistoricalWeakServices([]);
    } finally {
      setLoadingWeakServices(false);
    }

    if (questions[0] && answers[questions[0].id] !== undefined) {
      await fetchReviewForQuestion(questions[0], answers[questions[0].id], savedHistoryIdValue);
    }
  }

  function handleForceExit() {
    safeLocalStorageRemove(STORAGE_KEYS.simuladoDraft);
    clearSession();
    setQuestions([]);
    setAnswers({});
    setCurrentIndex(0);
    setCalculating(false);
    router.replace("/home");
  }

  function handleReset() {
    setQuestions([]);
    setAnswers({});
    setCurrentIndex(0);
    setTimeSpentByQuestion({});
    setSubmitted(false);
    setSavedHistoryId(null);
    setReviewByQuestion({});
    setLoadingReviewByQuestion({});
    setExamGuideInfo(null);
    setHistoricalWeakServices([]);
    setLoadingWeakServices(false);
    setScoreOverview(null);
    setShowScoreOverview(false);
    setError(null);
    setMarkedForReview(new Set());
    setHighlightsByQuestion({});
    setConfirmedAnswers(new Set());
    setShowPreSubmitSummary(false);
    setFocusMode(false);
    setCalculating(false);
    setMotivationalMessage(null);
    setLoadingMotivationalMessage(false);
    setCurrentPackId(null);
    setExpandedPackHistory(null);
    confettiFiredRef.current = false;
  }

  function toggleMarkForReview(questionId: string) {
    setMarkedForReview((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  }

  function setQuestionHighlights(questionId: string, highlights: QuestionHighlight[]) {
    setHighlightsByQuestion((prev) => ({ ...prev, [questionId]: highlights }));
  }

  function confirmAnswer(questionId: string) {
    setConfirmedAnswers((prev) => new Set(prev).add(questionId));
  }

  async function confirmAnswerAndReview(questionId: string) {
    confirmAnswer(questionId);
    const question = questions.find((item) => item.id === questionId);
    const selectedAnswer = answers[questionId];
    if (question && selectedAnswer !== undefined) {
      await fetchReviewForQuestion(question, selectedAnswer, savedHistoryId);
    }
  }

  function setConfidenceForQuestion(questionId: string, confidence: AnswerConfidence) {
    setConfidenceByQuestion((prev) => ({ ...prev, [questionId]: confidence }));
  }

  async function goToQuestion(index: number) {
    const clamped = Math.max(0, Math.min(questions.length - 1, index));
    if (inExamFlow && clamped !== currentIndex) recordCurrentQuestionTime();
    setCurrentIndex(clamped);
    questionEnteredAtRef.current = Date.now();

    if (submitted || confirmedAnswers.has(questions[clamped]?.id ?? "")) {
      const target = questions[clamped];
      if (target) {
        await fetchReviewForQuestion(
          target,
          answers[target.id] ?? target.correctOption,
          savedHistoryId,
        );
      }
    }
  }

  function navigateHome() {
    router.replace("/home");
  }

  function navigateToKcGaps() {
    router.push(`/kc?topics=${encodeURIComponent(strongestGapTopics.map(toTopicCode).join(","))}`);
  }

  function navigateToLabGaps() {
    router.push(
      `/lab/colar?focus=${encodeURIComponent(strongestGapTopics.join(", "))}&labText=${encodeURIComponent(buildGapLabSeed(strongestGapTopics))}`,
    );
  }

  if (!hydrated) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <p className="font-mono text-xs uppercase text-[var(--pixel-subtext)]">Carregando...</p>
      </main>
    );
  }

  const simuladoContextValue = {
    questions,
    answers,
    currentIndex,
    timeSpentByQuestion,
    reviewByQuestion,
    scoreOverview,
    calculating,
    loadingMotivationalMessage,
    motivationalMessage,
    submitted,
    inExamFlow,
    inReviewFlow,
    isActive,
    currentQuestion,
    answeredCount,
    timerLabel,
    session: session as {
      id: string;
      certificationCode: string;
      startedAt: string;
      endsAt: string;
      timerMode?: "COUNTDOWN_LOCK" | "COUNTUP_FREE" | "NONE";
      examStyle?: "EXAM" | "EXPLAIN_EACH";
    } | null,
    certificationName: certInfo?.name ?? null,
    packName: currentPackName,
    packId: currentPackId,
    durationSeconds: !session
      ? 0
      : session.timerMode === "COUNTUP_FREE"
        ? Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000))
        : session.timerMode === "NONE"
          ? 0
          : Math.max(
              0,
              Math.floor(
                (new Date(session.endsAt).getTime() - new Date(session.startedAt).getTime()) / 1000,
              ) - remainingSeconds,
            ),
    focusMode,
    isPaused,
    markedForReview,
    highlightsByQuestion,
    confirmedAnswers,
    allQuestionsAnswered,
    confidenceByQuestion,
    reportModalOpen,
    reportMessage,
    reportSubmitting,
    showPreSubmitSummary,
    currentReview,
    currentReviewOptions,
    loadingReviewByQuestion,
    historicalWeakServices,
    loadingWeakServices,
    weakServicesCurrentExam,
    strongestGapTopics,
    setAnswers,
    setFocusMode,
    setReportModalOpen,
    setShowPreSubmitSummary,
    goToQuestion,
    toggleMarkForReview,
    setQuestionHighlights,
    confirmAnswer,
    confirmAnswerAndReview,
    setConfidenceForQuestion,
    handleForceExit,
    handleReset,
    handleSubmitExam,
    reviewEachAnswer: session?.examStyle === "EXPLAIN_EACH",
    submitQuestionReport,
    resumeSession,
    pauseSession,
    navigateHome,
    navigateToKcGaps,
    navigateToLabGaps,
  };

  return (
    <SimuladoContext.Provider value={simuladoContextValue}>
      <TooltipProvider>
        <main data-study-session className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 xl:px-8">
          {process.env.NODE_ENV !== "production" && !inExamFlow && !inReviewFlow && (
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => void handleStartDevTest()}
                className="border border-yellow-700 px-3 py-2 text-xs uppercase text-yellow-300"
              >
                Simulado Teste (1q / 4s)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMockScoreOverview({
                    points: 742,
                    maxPoints: 1000,
                    minimumCertificationPoints: 700,
                    bestArea: {
                      topic: "IAM",
                      attempts: 12,
                      correct: 10,
                      wrong: 2,
                      accuracyPercent: 83,
                    },
                    weakestArea: {
                      topic: "Billing and Pricing",
                      attempts: 8,
                      correct: 3,
                      wrong: 5,
                      accuracyPercent: 38,
                    },
                  });
                  setShowScoreOverview(true);
                }}
                className="border border-[#334155] px-3 py-2 text-xs uppercase text-[#cbd5e1]"
              >
                Score mock (dev)
              </button>
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <PixelCard>
              <div className="flex items-center gap-2">
                <h1 className="font-mono text-sm uppercase text-[var(--pixel-primary)]">
                  Modo Simulado AWS
                </h1>
                <FeatureHelpButton
                  title="Modo Simulado AWS"
                  description="Prova cronometrada e fiel ao exam guide oficial da sua certificação, com 65 questões e 90 minutos. Você pode marcar questões para revisão, ver uma tela de revisão antes de enviar e, ao final, conferir seus pontos fracos por serviço."
                />
              </div>
              <p className="mt-2 font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">
                Simulado aderente à sua certificação alvo, com 65 questões e cronômetro de 90
                minutos.
              </p>
            </PixelCard>
          </motion.div>

          {!inReviewFlow && (activeOverview ?? (calculating && !submitted)) && (
            <SimuladoResultOverview
              overview={
                activeOverview ?? {
                  points: 0,
                  maxPoints: 1000,
                  minimumCertificationPoints: 700,
                  bestArea: null,
                  weakestArea: null,
                }
              }
              calculating={calculating}
              submitted={submitted}
              loadingMotivationalMessage={loadingMotivationalMessage}
              motivationalMessage={motivationalMessage}
              onHideOverview={
                process.env.NODE_ENV !== "production"
                  ? () => setShowScoreOverview(false)
                  : undefined
              }
            />
          )}

          {!inExamFlow && !inReviewFlow && !calculating && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: "easeOut", delay: 0.05 }}
              className="space-y-4"
            >
              {/* Certification header */}
              {!profile.certificationPresetCode?.trim() && (
                <PixelCard className="space-y-2">
                  <label
                    htmlFor="guest-certification"
                    className="font-mono text-[10px] uppercase text-[var(--pixel-primary)]"
                  >
                    Escolha sua certificação alvo
                  </label>
                  <select
                    id="guest-certification"
                    value={guestCertCode}
                    onChange={(event) => {
                      setGuestCertCode(event.target.value);
                      safeLocalStorageSet(STORAGE_KEYS.guestCertificationCode, event.target.value);
                      setCertInfo(null);
                    }}
                    className="w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] p-2 font-[var(--font-body)] text-[var(--pixel-text)]"
                  >
                    <option value="">Selecione uma certificação</option>
                    {certifications.map((certification) => (
                      <option key={certification.id} value={certification.code}>
                        {certification.code} — {certification.name}
                      </option>
                    ))}
                  </select>
                </PixelCard>
              )}
              {certInfo && (
                <div className="flex flex-wrap items-center justify-between gap-2 border border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-4 py-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">
                      Certificação alvo
                    </p>
                    <p className="mt-0.5 font-mono text-sm text-[var(--pixel-primary)]">
                      {certInfo.code} — {certInfo.name}
                    </p>
                  </div>
                  <a
                    href="/profile"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border border-[var(--pixel-border)] px-3 py-1.5 font-mono text-[10px] uppercase text-[var(--pixel-subtext)] hover:border-[var(--pixel-primary)] hover:text-[var(--pixel-primary)]"
                  >
                    Alterar no perfil ↗
                  </a>
                </div>
              )}

              <PixelCard className="space-y-0 p-0 overflow-hidden">
                {/* Tabs */}
                <div className="flex border-b border-[var(--pixel-border)]">
                  {(["simulados", "examGuide"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={[
                        "flex-1 px-4 py-3 font-mono text-[10px] uppercase transition-colors",
                        activeTab === tab
                          ? "border-b-2 border-[var(--pixel-primary)] bg-[var(--pixel-bg)] text-[var(--pixel-primary)]"
                          : "text-[var(--pixel-subtext)] hover:text-[var(--pixel-text)]",
                      ].join(" ")}
                    >
                      {tab === "simulados" ? "Simulados" : "Exam Guide"}
                    </button>
                  ))}
                </div>

                {/* Simulados Tab */}
                {activeTab === "simulados" && (
                  <div className="space-y-4 p-4">
                    <SimuladoPacksGrid
                      packs={packs}
                      packsLoading={packsLoading}
                      error={error}
                      packsFilter={packsFilter}
                      packsDifficultyFilter={packsDifficultyFilter}
                      packsSearch={packsSearch}
                      packsSort={packsSort}
                      packsView={packsView}
                      expandedPackHistory={expandedPackHistory}
                      loading={loading}
                      onFilterChange={setPacksFilter}
                      onDifficultyFilterChange={setPacksDifficultyFilter}
                      onSearchChange={setPacksSearch}
                      onSortChange={setPacksSort}
                      onViewChange={setPacksView}
                      onRefresh={() => setPacksRefreshKey((k) => k + 1)}
                      onToggleHistory={(id) => setExpandedPackHistory(id)}
                      onStartPack={handleOpenPackConfig}
                      onSharePack={handleSharePack}
                    />
                    {shareMessage && (
                      <p
                        role="status"
                        className="font-mono text-[10px] uppercase text-[var(--pixel-accent)]"
                      >
                        {shareMessage}
                      </p>
                    )}
                  </div>
                )}

                {/* Exam Guide Tab */}
                {activeTab === "examGuide" && (
                  <div className="space-y-4 p-4">
                    <SimuladoExamGuide
                      examGuideInfo={examGuideInfo}
                      loadingExamGuide={loadingExamGuide}
                      examGuideError={examGuideError}
                    />
                  </div>
                )}
              </PixelCard>
            </motion.div>
          )}

          <SimuladoExamFlow />

          <SimuladoResumeModal
            open={showResumeModal}
            draft={resumeDraft}
            timerLabel={timerLabel}
            onResume={() => {
              if (!resumeDraft) return;
              setCurrentPackId(resumeDraft.packId);
              setCurrentPackName(resumeDraft.packName);
              setQuestions(resumeDraft.questions);
              setAnswers(resumeDraft.answers as StudyAnswerMap);
              setCurrentIndex(resumeDraft.currentIndex);
              setMarkedForReview(new Set(resumeDraft.markedForReview));
              setHighlightsByQuestion(resumeDraft.highlights ?? {});
              if (isPaused) resumeSession();
              setShowResumeModal(false);
              setResumeDraft(null);
            }}
            onDiscard={() => {
              safeLocalStorageRemove(STORAGE_KEYS.simuladoDraft);
              clearSession();
              setShowResumeModal(false);
              setResumeDraft(null);
            }}
          />
        </main>
      </TooltipProvider>
    </SimuladoContext.Provider>
  );
}
