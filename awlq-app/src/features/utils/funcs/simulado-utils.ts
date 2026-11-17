import { StudyAnswerMap } from "@/features/study";
import { isAnswerCorrect } from "@/features/study/services";
import { QuestionOption, StudyQuestion } from "@/lib/types";
import { ScoreOverviewData, TopicPerformance } from "@/types/questions";

export function getAverageQuestionTime(questions: StudyQuestion[], times: Record<string, number>): number {
  return questions.length ? questions.reduce((sum, question) => sum + (times[question.id] ?? 0), 0) / questions.length : 0;
}

export function hasSubstantialStaticExplanation(explanation: string | undefined): boolean {
  return (explanation?.trim().length ?? 0) >= 40;
}


export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mm = Math.floor(clamped / 60)
    .toString()
    .padStart(2, "0");
  const ss = (clamped % 60).toString().padStart(2, "0");
  return `${mm}:${ss}`;
}

export function playAlarmBeep() {
  try {
    const ctx = new AudioContext();
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.4, ctx.currentTime + i * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.35 + 0.3);
      osc.start(ctx.currentTime + i * 0.35);
      osc.stop(ctx.currentTime + i * 0.35 + 0.3);
    }
  } catch {
    // Web Audio API não disponível
  }
}

export function playSuccessSound() {
  try {
    const ctx = new AudioContext();
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.25);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.25);
    });
  } catch {
    // Web Audio API não disponível
  }
}

export function playDefeatSound() {
  try {
    const ctx = new AudioContext();
    const notes = [392, 349, 294, 220];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = "sawtooth";
      gain.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.22 + 0.35);
      osc.start(ctx.currentTime + i * 0.22);
      osc.stop(ctx.currentTime + i * 0.22 + 0.35);
    });
  } catch {
    // Web Audio API não disponível
  }
}

export async function triggerConfetti() {
  try {
    const confetti = (await import("canvas-confetti")).default;

    // canvas-confetti's default export always runs with useWorker: true, which
    // transfers the canvas to a Web Worker it spins up from a blob: URL. This
    // app's CSP has no worker-src/blob allowance, so the worker silently fails
    // to load while the canvas is already handed off to it — leaving a blank,
    // unusable canvas with no error anywhere in our code. Using our own canvas
    // via confetti.create(..., { useWorker: false }) keeps rendering on the
    // main thread, which this CSP does allow.
    const canvas = document.createElement("canvas");
    canvas.style.position = "fixed";
    canvas.style.top = "0";
    canvas.style.left = "0";
    // With a custom canvas, { resize: true } sizes it off getBoundingClientRect()
    // instead of the window, so the CSS size must be set explicitly or it stays
    // at the default 300x150 intrinsic canvas size.
    canvas.style.width = "100vw";
    canvas.style.height = "100vh";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "9999";
    document.body.appendChild(canvas);

    const fire = confetti.create(canvas, { resize: true, useWorker: false });
    fire({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
    setTimeout(() => fire({ particleCount: 60, spread: 120, origin: { x: 0.1, y: 0.5 } }), 300);
    setTimeout(() => fire({ particleCount: 60, spread: 120, origin: { x: 0.9, y: 0.5 } }), 500);
    setTimeout(() => canvas.remove(), 4500);
  } catch (error) {
    console.error("Falha ao carregar ou disparar canvas-confetti:", error);
  }
}

export function buildTopicPerformance(questions: StudyQuestion[], answers: StudyAnswerMap): TopicPerformance[] {
  const byTopic = new Map<string, TopicPerformance>();

  for (const question of questions) {
    const topic = question.topic?.trim() || "OUTROS";
    const key = topic.toUpperCase();
    const current =
      byTopic.get(key) ??
      ({
        topic,
        attempts: 0,
        correct: 0,
        wrong: 0,
        accuracyPercent: 0,
      } satisfies TopicPerformance);

    current.attempts += 1;
    const correct = isAnswerCorrect({
      questionType: question.questionType,
      answer: answers[question.id],
      correctOption: question.correctOption as QuestionOption,
      correctOptions: question.correctOptions as QuestionOption[],
    });

    if (correct) {
      current.correct += 1;
    } else {
      current.wrong += 1;
    }

    byTopic.set(key, current);
  }

  return Array.from(byTopic.values())
    .map((item) => ({
      ...item,
      accuracyPercent: item.attempts > 0 ? Math.round((item.correct / item.attempts) * 100) : 0,
    }))
    .sort((a, b) => b.accuracyPercent - a.accuracyPercent || b.correct - a.correct || b.attempts - a.attempts);
}

export function buildScoreOverview(correct: number, total: number, topicPerformance: TopicPerformance[], passingScorePercent = 70): ScoreOverviewData {
  const maxPoints = 1000;
  const minimumCertificationPoints = Math.round(passingScorePercent * 10);
  const points = total > 0 ? Math.round((correct / total) * maxPoints) : 0;

  const bestArea = topicPerformance.length > 0 ? topicPerformance[0] : null;
  const weakestArea =
    topicPerformance.length > 0 ? [...topicPerformance].sort((a, b) => a.accuracyPercent - b.accuracyPercent)[0] : null;

  return {
    points,
    maxPoints,
    minimumCertificationPoints,
    bestArea,
    weakestArea,
  };
}
