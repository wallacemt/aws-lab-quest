"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Play, ShieldCheck, Swords, TriangleAlert } from "lucide-react";
import { PixelButton } from "@/components/ui/pixel-button";
import { PixelCard } from "@/components/ui/pixel-card";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useSimulatedExam } from "@/hooks/useSimulatedExam";
import { useUserProfile } from "@/hooks/useUserProfile";
import { STORAGE_KEYS, safeLocalStorageGet, safeLocalStorageSet } from "@/lib/storage";
import type { RulesConsentMap } from "@/types/questions";
import type { SimuladoDraft } from "@/lib/types";
import {
  createSimuladoPreset,
  listSimuladoPresets,
  type SimuladoPreset,
} from "@/features/study/services/simulado-presets";
import { isRulesConsentValid } from "@/features/study/lib/simulado-start";

export type SimuladoConfig = {
  examStyle: "EXAM" | "EXPLAIN_EACH";
  timerMode: "COUNTDOWN_LOCK" | "COUNTUP_FREE" | "NONE";
  timerMinutes: number | null;
};
const defaultConfig: SimuladoConfig = {
  examStyle: "EXAM",
  timerMode: "COUNTDOWN_LOCK",
  timerMinutes: null,
};
const styleOptions: { value: SimuladoConfig["examStyle"]; title: string; description: string }[] = [
  {
    value: "EXAM",
    title: "Prova real",
    description:
      "Você só descobre o que acertou e errou na revisão final, reproduzindo o exame oficial.",
  },
  {
    value: "EXPLAIN_EACH",
    title: "Explicação após cada resposta",
    description:
      "Mostra se você acertou e a explicação imediatamente após cada questão — bom para estudo ativo.",
  },
];
const timerOptions: { value: SimuladoConfig["timerMode"]; title: string; description: string }[] = [
  {
    value: "COUNTDOWN_LOCK",
    title: "Regressivo, bloqueia ao zerar",
    description: "Tempo total definido. Ao chegar a zero, o simulado é enviado automaticamente.",
  },
  {
    value: "COUNTUP_FREE",
    title: "Cronômetro livre",
    description: "Conta o tempo gasto apenas como referência, sem bloquear ou enviar o simulado.",
  },
  {
    value: "NONE",
    title: "Sem cronômetro",
    description: "Nenhuma contagem de tempo — ideal para revisão sem pressão.",
  },
];
const rules = [
  "O simulado apresenta questões em sequência; o estilo e o cronômetro seguem a configuração escolhida acima.",
  "Não é permitido consultar materiais externos durante a prova.",
  "O objetivo é simular o ambiente real da certificação AWS.",
  "Ao iniciar, mantenha foco contínuo até o envio final.",
];

type Props = {
  packId: string;
  examMinutes: number;
  onCancel: () => void;
  variant: "page" | "dialog";
  onBusyChange?: (busy: boolean) => void;
};

export function SimuladoStartForm({ packId, examMinutes, onCancel, variant, onBusyChange }: Props) {
  const router = useRouter();
  const { profile } = useUserProfile();
  const { requireAuth } = useRequireAuth();
  const { hydrated: examHydrated, isActive } = useSimulatedExam();
  const rulesConsent = useLocalStorage<RulesConsentMap>(STORAGE_KEYS.simuladoRulesConsent, {});
  const consentScope = profile.certificationPresetCode?.trim() || "default";
  const [config, setConfig] = useState(defaultConfig);
  const [rulesAccepted, setRulesAccepted] = useState(false);
  const [consentHydrated, setConsentHydrated] = useState(false);
  const [savedConsent, setSavedConsent] = useState(false);
  const [consentExpiry, setConsentExpiry] = useState("");
  const [view, setView] = useState<"config" | "presets" | "create">("config");
  const [presets, setPresets] = useState<SimuladoPreset[]>([]);
  const [presetsLoading, setPresetsLoading] = useState(true);
  const [presetsError, setPresetsError] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [presetError, setPresetError] = useState("");
  const [startError, setStartError] = useState("");
  const [busy, setBusy] = useState(false);
  const selectedStyleRef = useRef<HTMLInputElement>(null);
  const visiblePresets = useMemo(
    () =>
      presets.filter((preset) => preset.name.toLowerCase().includes(search.trim().toLowerCase())),
    [presets, search],
  );
  const loadPresets = useCallback(async () => {
    setPresetsLoading(true);
    setPresetsError(false);
    try {
      setPresets(await listSimuladoPresets());
    } catch {
      setPresetsError(true);
    } finally {
      setPresetsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPresets();
  }, [loadPresets]);
  useEffect(() => {
    if (!rulesConsent.hydrated) return;
    const expiresAt = rulesConsent.value[consentScope];
    const valid = isRulesConsentValid(rulesConsent.value, consentScope, Date.now());
    setSavedConsent(valid);
    setRulesAccepted(valid);
    setConsentExpiry(valid ? expiresAt : "");
    setConsentHydrated(true);
  }, [consentScope, rulesConsent.hydrated, rulesConsent.value]);

  async function createPreset() {
    setPresetError("");
    try {
      const preset = await createSimuladoPreset({
        ...config,
        timerMinutes:
          config.timerMode === "COUNTDOWN_LOCK" ? (config.timerMinutes ?? examMinutes) : null,
        name,
      });
      setPresets((current) => [preset, ...current]);
      setConfig(preset);
      setView("config");
    } catch (error) {
      setPresetError(error instanceof Error ? error.message : "Não foi possível salvar.");
    }
  }

  function handleConfirm() {
    if (!rulesAccepted || !packId || busy) return;
    if (!requireAuth()) return;
    setStartError("");
    setBusy(true);
    onBusyChange?.(true);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    try {
      safeLocalStorageSet(STORAGE_KEYS.simuladoPendingStart, { packId, config });
    } catch {
      setStartError(
        "Não foi possível preparar o simulado neste navegador. Verifique se o armazenamento local está liberado e tente de novo.",
      );
      setBusy(false);
      onBusyChange?.(false);
      return;
    }
    try {
      rulesConsent.setValue((prev) => ({ ...prev, [consentScope]: expiresAt }));
    } catch {
      /* O início já foi preparado; consentimento pode ser aceito novamente depois. */
    }
    router.push("/simulado");
  }

  const expiresLabel = (() => {
    if (!consentExpiry) return "";
    const expiry = new Date(consentExpiry);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const prefix =
      expiry.toDateString() === tomorrow.toDateString() ? "VÁLIDAS ATÉ AMANHÃ, " : "VÁLIDAS ATÉ ";
    return `${prefix}${expiry.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  })();

  if (!examHydrated)
    return (
      <div className="flex justify-end border-t border-[var(--pixel-border)] pt-4">
        <PixelButton disabled>Carregando simulado…</PixelButton>
      </div>
    );
  if (isActive)
    return (
      <div className="space-y-4">
        <PixelCard className="space-y-3 border-[var(--pixel-primary)]">
          <div className="flex items-center gap-2 font-mono text-xs uppercase text-[var(--pixel-primary)]">
            <Swords size={20} /> Você já tem um simulado em andamento
          </div>
          <p className="font-[var(--font-body)] text-sm">
            Termine ou envie a prova atual antes de começar outra.
          </p>
          <p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">
            Pack atual:{" "}
            {safeLocalStorageGet<SimuladoDraft | null>(STORAGE_KEYS.simuladoDraft, null)
              ?.packName || "Simulado em andamento"}
          </p>
        </PixelCard>
        <div className="flex flex-wrap justify-end gap-2">
          <PixelButton variant="ghost" onClick={onCancel}>
            Fechar
          </PixelButton>
          <PixelButton onClick={() => router.push("/simulado")}>
            <Play size={16} /> Continuar simulado
          </PixelButton>
        </div>
      </div>
    );

  const radioCard = (checked: boolean) =>
    [
      "relative block min-h-11 cursor-pointer rounded-2xl border-2 p-3 pr-9 text-left font-[var(--font-body)] transition-colors",
      checked
        ? "border-[var(--pixel-primary)] bg-[var(--pixel-bg)]"
        : "border-[var(--pixel-border)] hover:border-[var(--pixel-primary)]",
    ].join(" ");
  const rulesContent = (
    <>
      <ul className="space-y-2 font-[var(--font-body)] text-sm text-[var(--pixel-text)]">
        {rules.map((rule, i) => (
          <li key={rule}>
            {i + 1}. {rule}
          </li>
        ))}
      </ul>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-3 py-3">
        <input
          type="checkbox"
          checked={rulesAccepted}
          onChange={(e) => setRulesAccepted(e.target.checked)}
          className="mt-1 size-5"
        />
        <span className="font-[var(--font-body)] text-sm text-[var(--pixel-text)]">
          Li e aceito as regras do simulado para reproduzir um ambiente real de prova.
        </span>
      </label>
    </>
  );
  return (
    <div className={variant === "page" ? "space-y-4" : "space-y-4 pb-4"}>
      <PixelCard className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <PixelButton
            variant={
              view === "config" &&
              config.examStyle === "EXAM" &&
              config.timerMode === "COUNTDOWN_LOCK" &&
              config.timerMinutes === null
                ? "primary"
                : "ghost"
            }
            onClick={() => {
              setConfig(defaultConfig);
              setView("config");
            }}
          >
            Padrão
          </PixelButton>
          <PixelButton
            variant={view === "presets" ? "primary" : "ghost"}
            onClick={() => setView("presets")}
          >
            Selecionar preset
          </PixelButton>
          <PixelButton
            variant={view === "create" ? "primary" : "ghost"}
            onClick={() => setView("create")}
          >
            Criar preset
          </PixelButton>
        </div>
        {view === "config" && (
          <div className="space-y-5">
            <fieldset>
              <legend className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">
                Estilo de prova
              </legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {styleOptions.map((option) => {
                  const checked = config.examStyle === option.value;
                  return (
                    <label key={option.value} className={radioCard(checked)}>
                      <input
                        ref={checked ? selectedStyleRef : undefined}
                        className="peer sr-only"
                        type="radio"
                        name="exam-style"
                        value={option.value}
                        checked={checked}
                        onChange={() => setConfig((prev) => ({ ...prev, examStyle: option.value }))}
                      />
                      <Check
                        aria-hidden="true"
                        size={16}
                        className={`absolute right-2 top-2 text-[var(--pixel-primary)] ${checked ? "" : "hidden"}`}
                      />
                      <strong className="block pr-6 text-sm text-[var(--pixel-text)]">
                        {option.title}
                      </strong>
                      <span className="mt-1 block text-xs text-[var(--pixel-subtext)]">
                        {option.description}
                      </span>
                      <span className="pointer-events-none absolute inset-0 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--pixel-text)]" />
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend className="font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">
                Cronômetro
              </legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {timerOptions.map((option) => {
                  const checked = config.timerMode === option.value;
                  return (
                    <label key={option.value} className={radioCard(checked)}>
                      <input
                        className="peer sr-only"
                        type="radio"
                        name="timer-mode"
                        value={option.value}
                        checked={checked}
                        onChange={() =>
                          setConfig((prev) => ({
                            ...prev,
                            timerMode: option.value,
                            timerMinutes:
                              option.value === "COUNTDOWN_LOCK"
                                ? (prev.timerMinutes ?? examMinutes)
                                : null,
                          }))
                        }
                      />
                      <Check
                        aria-hidden="true"
                        size={16}
                        className={`absolute right-2 top-2 text-[var(--pixel-primary)] ${checked ? "" : "hidden"}`}
                      />
                      <strong className="block pr-6 text-sm text-[var(--pixel-text)]">
                        {option.title}
                      </strong>
                      <span className="mt-1 block text-xs text-[var(--pixel-subtext)]">
                        {option.description}
                      </span>
                      <span className="pointer-events-none absolute inset-0 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--pixel-text)]" />
                    </label>
                  );
                })}
              </div>
              {config.timerMode === "COUNTDOWN_LOCK" && (
                <label className="mt-3 block font-[var(--font-body)] text-sm text-[var(--pixel-text)]">
                  Minutos de prova
                  <input
                    aria-label="Minutos de prova"
                    inputMode="numeric"
                    type="number"
                    min={1}
                    max={600}
                    value={config.timerMinutes ?? examMinutes}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        timerMinutes: Math.max(1, Number(e.target.value)),
                      }))
                    }
                    className="mt-1 block w-40 border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] p-2 text-base"
                  />
                </label>
              )}
            </fieldset>
          </div>
        )}
        {view === "presets" && (
          <div className="space-y-2">
            <input
              aria-label="Buscar presets"
              placeholder="Buscar preset..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] p-2 font-[var(--font-body)]"
            />
            {presetsLoading ? (
              <p className="font-mono text-[10px]">CARREGANDO PRESETS…</p>
            ) : presetsError ? (
              <div role="status" className="space-y-2">
                <p className="flex items-center gap-2 font-[var(--font-body)] text-sm">
                  <TriangleAlert size={16} className="text-[var(--pixel-danger)]" />
                  Não foi possível carregar seus presets agora. Use a configuração manual.
                </p>
                <PixelButton variant="ghost" onClick={() => void loadPresets()}>
                  Tentar de novo
                </PixelButton>
              </div>
            ) : (
              <>
                <div className="max-h-56 space-y-2 overflow-y-auto">
                  {visiblePresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setConfig(preset);
                        setView("config");
                      }}
                      className="block w-full border-2 border-[var(--pixel-border)] p-2 text-left font-[var(--font-body)] hover:border-[var(--pixel-primary)]"
                    >
                      <strong>{preset.name}</strong>
                      <span className="block text-xs text-[var(--pixel-subtext)]">
                        {preset.examStyle} · {preset.timerMode}
                        {preset.timerMode === "COUNTDOWN_LOCK"
                          ? ` · ${preset.timerMinutes ?? examMinutes} min`
                          : ""}
                      </span>
                    </button>
                  ))}
                </div>
                {visiblePresets.length === 0 && (
                  <p className="font-[var(--font-body)] text-sm text-[var(--pixel-subtext)]">
                    {presets.length
                      ? "Nenhum preset encontrado."
                      : "Você ainda não salvou presets."}
                  </p>
                )}
              </>
            )}
          </div>
        )}
        {view === "create" && (
          <div className="space-y-2">
            <input
              aria-label="Nome do preset"
              maxLength={40}
              placeholder="Nome do preset"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] p-2 font-[var(--font-body)]"
            />
            {presetError && (
              <p role="alert" className="text-sm text-red-400">
                {presetError}
              </p>
            )}
            <PixelButton onClick={() => void createPreset()} disabled={!name.trim()}>
              Salvar configuração atual
            </PixelButton>
          </div>
        )}
        <p className="font-[var(--font-body)] text-xs text-[var(--pixel-subtext)]">
          Presets usam busca e filtro local; o limite por usuário mantém essa lista pequena.
        </p>
      </PixelCard>
      {consentHydrated &&
        (savedConsent ? (
          <details className="border-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] p-4">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-mono text-[10px] uppercase text-[var(--pixel-subtext)]">
              <ShieldCheck size={16} />
              Regras aceitas · {expiresLabel}
            </summary>
            <div className="mt-3 space-y-3">{rulesContent}</div>
          </details>
        ) : (
          <PixelCard className="space-y-3">
            <p className="font-mono text-[10px] uppercase text-yellow-800 dark:text-yellow-300">
              Regras do Simulado
            </p>
            {rulesContent}
          </PixelCard>
        ))}
      {startError && (
        <p
          role="alert"
          className="border-2 border-[var(--pixel-danger)] p-3 font-[var(--font-body)] text-sm text-[var(--pixel-danger)]"
        >
          {startError}
        </p>
      )}
      <div
        className={
          variant === "dialog"
            ? "sticky bottom-0 flex justify-end gap-2 border-t-2 border-[var(--pixel-border)] bg-[var(--pixel-card)] py-3"
            : "flex justify-end gap-2"
        }
      >
        <PixelButton variant="ghost" onClick={onCancel} disabled={busy}>
          Cancelar
        </PixelButton>
        <PixelButton
          onClick={handleConfirm}
          disabled={!rulesAccepted || !consentHydrated || busy}
          aria-busy={busy}
        >
          {busy ? (
            <>
              <Loader2 size={16} className="animate-spin motion-reduce:animate-none" />
              Iniciando…
            </>
          ) : (
            <>
              <Play size={16} />
              Iniciar simulado
            </>
          )}
        </PixelButton>
      </div>
    </div>
  );
}
