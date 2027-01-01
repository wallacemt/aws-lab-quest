"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ClipboardPaste, Lock } from "lucide-react";
import type { LabDifficulty } from "@prisma/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Nimbo } from "@/components/town/Nimbo";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { PixelSegmented } from "@/components/ui/pixel-segmented";
import { useQuest } from "@/hooks/useQuest";
import { useUserProfile } from "@/hooks/useUserProfile";
import { inferCertificationCode } from "@/lib/certification-presets";
import { LabCertifications, LabFacts } from "../components/LabFacts";
import {
  getCertificationFamily,
  LAB_CERTIFICATIONS,
  LAB_DIFFICULTY_LABEL,
  REQUIRED_LAB_SLUG,
  type LabCardData,
} from "../lib/labs";
import "../labs.css";

const ALL = "all";
const DIFFICULTIES = Object.keys(LAB_DIFFICULTY_LABEL) as LabDifficulty[];
const SELECT_CLASS =
  "min-h-11 w-full rounded-xl border-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] px-3 text-base text-[var(--pixel-text)]";

export function LabCatalogScreen({ labs }: { labs: LabCardData[] }) {
  const { profile } = useUserProfile();
  const { activeQuest } = useQuest();
  const [difficulty, setDifficulty] = useState<LabDifficulty | typeof ALL>(ALL);
  const [certification, setCertification] = useState(ALL);
  const [service, setService] = useState(ALL);

  const myCertification = getCertificationFamily(
    inferCertificationCode(profile.certification ?? ""),
  );
  const certifications = useMemo(() => uniqueSorted(labs.flatMap((l) => l.certifications)), [labs]);
  const services = useMemo(() => uniqueSorted(labs.flatMap((l) => l.services)), [labs]);
  const visible = labs.filter(
    (lab) =>
      (difficulty === ALL || lab.difficulty === difficulty) &&
      (certification === ALL || lab.certifications.includes(certification)) &&
      (service === ALL || lab.services.includes(service)),
  );
  const questInProgress = Boolean(activeQuest && !activeQuest.completed);

  return (
    <AppLayout credits>
      <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1>Labs práticos na AWS</h1>
            <p className="mt-2 text-lg text-[var(--pixel-subtext)]">
              Siga o passo a passo na sua conta, pelo console ou pela linha de comando.
            </p>
          </div>
          <Link href="/lab/colar" className="lab-link" data-variant="ghost">
            <ClipboardPaste size={18} aria-hidden="true" /> Colar um lab meu
          </Link>
        </header>

        {questInProgress && (
          <PixelCard className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-base">
              Você tem uma quest em andamento: <strong>{activeQuest!.title}</strong>
            </p>
            <Link href="/quest" className="lab-link">
              Continuar quest
            </Link>
          </PixelCard>
        )}

        {labs.some((lab) => lab.locked) && (
          <PixelCard className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-2xl text-base">
              <strong>Comece pelo orçamento.</strong> Os outros labs abrem quando você concluir o
              alerta de gastos, que protege sua conta de cobranças inesperadas.
            </p>
            <Link href={`/lab/${REQUIRED_LAB_SLUG}`} className="lab-link">
              Começar
            </Link>
          </PixelCard>
        )}

        {labs.length > 0 && (
          <PixelCard className="grid items-end gap-4 md:grid-cols-[auto_1fr_1fr]">
            <PixelSegmented
              legend="Dificuldade"
              value={difficulty}
              onChange={setDifficulty}
              options={[
                { value: ALL, label: "Todas" },
                ...DIFFICULTIES.map((value) => ({ value, label: LAB_DIFFICULTY_LABEL[value] })),
              ]}
            />
            <label className="block text-sm font-bold text-[var(--pixel-subtext)]">
              Certificação
              <select
                className={`mt-2 ${SELECT_CLASS}`}
                value={certification}
                onChange={(event) => setCertification(event.target.value)}
              >
                <option value={ALL}>Todas</option>
                {certifications.map((code) => (
                  <option key={code} value={code}>
                    {code} · {LAB_CERTIFICATIONS[code as keyof typeof LAB_CERTIFICATIONS] ?? code}
                    {code === myCertification ? " (a sua)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-bold text-[var(--pixel-subtext)]">
              Serviço
              <select
                className={`mt-2 ${SELECT_CLASS}`}
                value={service}
                onChange={(event) => setService(event.target.value)}
              >
                <option value={ALL}>Todos</option>
                {services.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
          </PixelCard>
        )}

        <p className="sr-only" aria-live="polite">
          {visible.length} labs na lista
        </p>

        {DIFFICULTIES.map((level) => {
          const group = visible.filter((lab) => lab.difficulty === level);
          if (group.length === 0) return null;
          return (
            <section key={level} aria-labelledby={`labs-${level}`} className="space-y-4">
              <h2 id={`labs-${level}`} className="font-[family-name:var(--font-display)] text-3xl">
                {LAB_DIFFICULTY_LABEL[level]}
              </h2>
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.map((lab) => (
                  <li key={lab.slug}>
                    <LabCard lab={lab} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        {visible.length === 0 && (
          <PixelCard className="flex flex-col items-center gap-4 py-8 text-center">
            <Nimbo pose="sleep" size={120} />
            {labs.length === 0 ? (
              <p className="text-lg">A oficina ainda está sem labs. Você já pode colar um seu.</p>
            ) : (
              <>
                <p className="text-lg">Nenhum lab combina com esses filtros.</p>
                <PixelButton
                  variant="ghost"
                  onClick={() => {
                    setDifficulty(ALL);
                    setCertification(ALL);
                    setService(ALL);
                  }}
                >
                  Limpar filtros
                </PixelButton>
              </>
            )}
          </PixelCard>
        )}
      </main>
    </AppLayout>
  );
}

function LabCard({ lab }: { lab: LabCardData }) {
  return (
    <article className="lab-card">
      <LabCertifications codes={lab.certifications} />
      <h3>
        <Link href={`/lab/${lab.slug}`}>{lab.title}</Link>
      </h3>
      <p className="text-base text-[var(--pixel-subtext)]">{lab.summary}</p>
      {lab.required && !lab.completed && (
        <span className="lab-chip self-start">Obrigatório, faça primeiro</span>
      )}
      {lab.locked && (
        <span className="lab-chip self-start">
          <Lock size={15} aria-hidden="true" /> Bloqueado
        </span>
      )}
      <p className="text-sm font-bold">{lab.services.join(" · ")}</p>
      <div className="mt-auto space-y-3">
        <LabFacts {...lab} />
        {lab.completed ? (
          <span className="lab-chip" data-tone="done">
            <Check size={15} aria-hidden="true" /> Concluído
          </span>
        ) : (
          lab.doneCount > 0 && (
            <div>
              <p className="mb-1 text-sm font-bold">
                {lab.doneCount} de {lab.stepCount} etapas
              </p>
              <div className="lab-meter" aria-hidden="true">
                <span style={{ width: `${(lab.doneCount / lab.stepCount) * 100}%` }} />
              </div>
            </div>
          )
        )}
      </div>
    </article>
  );
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, "pt-BR"));
}
