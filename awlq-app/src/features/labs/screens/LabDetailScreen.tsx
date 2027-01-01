"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CircleCheck, Terminal, MousePointerClick, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "@/components/layout/AppLayout";
import { Nimbo } from "@/components/town/Nimbo";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { PixelSegmented } from "@/components/ui/pixel-segmented";
import {
  useProgressNotifications,
  type ProgressPayload,
} from "@/features/study/components/notifications/useProgressNotifications";
import { useAuth } from "@/hooks/useAuth";
import { useUserProfile } from "@/hooks/useUserProfile";
import { LabDiagram } from "../components/LabDiagram";
import { LabCertifications, LabFacts } from "../components/LabFacts";
import { LabMarkdown } from "../components/LabMarkdown";
import { CLEANUP_STEP_ID } from "../lib/lab-body";
import type { LabDetail } from "../server/lab-service";
import "../labs.css";

type Path = "console" | "cli";
const PATH_KEY = "lab-path";
const HEADING = "font-[family-name:var(--font-display)] text-3xl";

export function LabDetailScreen({ lab }: { lab: LabDetail }) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { refreshTotalXp } = useUserProfile();
  const notifyProgress = useProgressNotifications();
  const [path, setPath] = useState<Path>("console");
  const [done, setDone] = useState(lab.completedSteps);
  const [completed, setCompleted] = useState(lab.completed);
  const [busy, setBusy] = useState(false);

  const { steps } = lab.body;
  const allDone = done.length === steps.length;

  useEffect(() => {
    if (window.localStorage.getItem(PATH_KEY) === "cli") setPath("cli");
  }, []);

  function choosePath(next: Path) {
    setPath(next);
    window.localStorage.setItem(PATH_KEY, next);
  }

  async function toggleStep(id: string) {
    const previous = done;
    const next = done.includes(id) ? done.filter((item) => item !== id) : [...done, id];
    setDone(next);
    setBusy(true);
    try {
      const response = await fetch(`/api/labs/${lab.slug}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completedSteps: next }),
      });
      if (!response.ok) throw new Error();
    } catch {
      setDone(previous);
      toast.error("Não foi possível salvar essa etapa. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    setBusy(true);
    try {
      const response = await fetch(`/api/labs/${lab.slug}/complete`, { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as Partial<ProgressPayload> & {
        error?: string;
        xp?: number;
      };
      if (!response.ok) throw new Error(data.error);
      setCompleted(true);
      if (data.xp !== undefined) {
        toast.success(`Lab concluído: +${data.xp} XP`);
        notifyProgress(data as ProgressPayload);
        void refreshTotalXp();
      }
      router.refresh();
    } catch (error) {
      toast.error((error instanceof Error && error.message) || "Não foi possível concluir o lab.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppLayout credits>
      <main data-study-session className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
        <PixelCard className="space-y-4 p-6">
          <LabCertifications codes={lab.certifications} />
          <h1>{lab.title}</h1>
          <LabMarkdown>{lab.body.objective}</LabMarkdown>
          <LabFacts {...lab} stepCount={steps.length} />
          <p className="text-sm font-bold">{lab.services.join(" · ")}</p>
        </PixelCard>

        <PixelCard className="space-y-4 p-6">
          <h2 className={HEADING}>Arquitetura</h2>
          <LabDiagram diagram={lab.diagram} />
        </PixelCard>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0 space-y-6">
            <PixelCard className="space-y-4 p-6">
              <h2 className={HEADING}>Antes de começar</h2>
              <LabMarkdown>{lab.body.prerequisites}</LabMarkdown>
            </PixelCard>

            {steps.map((step, index) => {
              const isDone = done.includes(step.id);
              const isCleanup = step.id === CLEANUP_STEP_ID;
              return (
                <PixelCard key={step.id} id={step.id} className="scroll-mt-24 space-y-4 p-6">
                  <h2 className={`flex items-center gap-3 ${HEADING}`}>
                    <span className="lab-chip" data-tone={isDone ? "done" : undefined}>
                      {index + 1}
                    </span>
                    {step.title}
                  </h2>
                  {isCleanup && (
                    <p className="flex items-center gap-2 text-base font-bold">
                      <TriangleAlert size={20} aria-hidden="true" className="flex-none" />
                      Não pule esta etapa: recursos esquecidos continuam gerando cobrança.
                    </p>
                  )}
                  {step.intro && <LabMarkdown>{step.intro}</LabMarkdown>}
                  <PixelSegmented
                    legend="Como você quer fazer"
                    value={path}
                    onChange={choosePath}
                    options={[
                      {
                        value: "console",
                        label: "Console",
                        icon: <MousePointerClick size={16} aria-hidden="true" />,
                      },
                      {
                        value: "cli",
                        label: "CLI",
                        icon: <Terminal size={16} aria-hidden="true" />,
                      },
                    ]}
                  />
                  <LabMarkdown>{step[path]}</LabMarkdown>
                  {step.check && (
                    <div className="flex gap-3 rounded-2xl bg-[var(--pixel-muted)] p-4">
                      <CircleCheck size={22} aria-hidden="true" className="mt-1 flex-none" />
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold">Como saber se deu certo</h3>
                        <LabMarkdown>{step.check}</LabMarkdown>
                      </div>
                    </div>
                  )}
                  {isAuthenticated && (
                    <PixelButton
                      variant={isDone ? "ghost" : "primary"}
                      aria-pressed={isDone}
                      disabled={busy}
                      onClick={() => void toggleStep(step.id)}
                    >
                      {isDone && <Check size={16} aria-hidden="true" />}
                      {isDone ? "Etapa feita" : "Marcar como feita"}
                    </PixelButton>
                  )}
                </PixelCard>
              );
            })}

            <PixelCard className="flex flex-wrap items-center gap-5 p-6">
              <Nimbo pose={completed ? "trophy" : allDone ? "cheer" : "point"} size={96} />
              <div className="min-w-0 flex-1 basis-64 space-y-3">
                {!isAuthenticated ? (
                  <>
                    <p className="text-lg">Entre para salvar o progresso e ganhar XP.</p>
                    <Link href={`/login?from=/lab/${lab.slug}`} className="lab-link">
                      Entrar
                    </Link>
                  </>
                ) : completed ? (
                  <>
                    <p className="text-lg">Lab concluído. O XP já está na sua conta.</p>
                    <Link href="/lab" className="lab-link">
                      Escolher outro lab
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="text-lg">
                      {allDone
                        ? "Tudo feito, com a conta limpa. Conclua para receber o XP."
                        : `Faltam ${steps.length - done.length} de ${steps.length} etapas para concluir.`}
                    </p>
                    <PixelButton disabled={!allDone || busy} onClick={() => void finish()}>
                      Concluir lab
                    </PixelButton>
                  </>
                )}
              </div>
            </PixelCard>

            <PixelCard className="space-y-3 p-6">
              <h2 className={HEADING}>Fontes</h2>
              <LabMarkdown>{lab.body.sources}</LabMarkdown>
            </PixelCard>
          </div>

          <nav aria-label="Etapas do lab" className="hidden lg:block">
            <PixelCard className="sticky top-24 space-y-3">
              <p className="text-sm font-bold">
                {done.length} de {steps.length} etapas
              </p>
              <div className="lab-meter" aria-hidden="true">
                <span style={{ width: `${(done.length / steps.length) * 100}%` }} />
              </div>
              <ol className="space-y-1">
                {steps.map((step, index) => (
                  <li key={step.id}>
                    <a
                      href={`#${step.id}`}
                      className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-base hover:bg-[var(--pixel-muted)]"
                    >
                      <span className="w-5 flex-none text-center font-extrabold">
                        {done.includes(step.id) ? (
                          <Check size={18} aria-label="Feita" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      {step.title}
                    </a>
                  </li>
                ))}
              </ol>
            </PixelCard>
          </nav>
        </div>
      </main>
    </AppLayout>
  );
}
