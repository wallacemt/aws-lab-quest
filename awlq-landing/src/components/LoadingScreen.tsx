import { useEffect, useState } from "react";
import { Nimbo } from "../acts/shared/Sprite";
import { useI18n } from "../i18n";
import { SLEEPY_AFTER, STATUS_EVERY } from "../loading/timing";
import type { LandingProgress } from "../services/landing-api";
import { reducedMotion } from "../smooth-scroll";

const statuses = ["loaderStatus1", "loaderStatus2", "loaderStatus3"] as const;

/** Tela do loading: só o Nimbo, o nome da cidade, uma linha de progresso e uma frase. */
export function LoadingScreen({
  settled,
  progress,
  mountedAt,
}: {
  settled: boolean;
  progress: LandingProgress;
  mountedAt: number;
}) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const [sleepy, setSleepy] = useState(false);

  useEffect(() => {
    if (settled || reducedMotion()) return;
    const timer = setInterval(
      () => setStep((value) => Math.min(value + 1, statuses.length - 1)),
      STATUS_EVERY,
    );
    return () => clearInterval(timer);
  }, [settled]);

  useEffect(() => {
    if (settled) return;
    const timer = setTimeout(
      () => setSleepy(true),
      Math.max(0, mountedAt + SLEEPY_AFTER - performance.now()),
    );
    return () => clearTimeout(timer);
  }, [settled, mountedAt]);

  const status = settled ? t("loaderReady") : t(statuses[step]);
  const napping = sleepy && !settled;
  const fill = settled ? 1 : progress;

  return (
    <div className="loader-screen">
      <div className="loader-stage">
        <div className="loader-nimbo" data-state={settled ? "ready" : napping ? "sleep" : "idle"}>
          <Nimbo pose={settled ? "cheer" : napping ? "sleep" : "idle"} blink size={112} />
          {napping && (
            <span className="loader-z" aria-hidden="true">
              <i>z</i>
              <i>z</i>
            </span>
          )}
        </div>
        <span className="loader-shadow" aria-hidden="true" />
        <p className="loader-tag">Cloud Town</p>
        <div
          className="loader-line"
          role="progressbar"
          aria-label={t("loaderLabel")}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={fill === null ? undefined : Math.round(fill * 100)}
        >
          <span
            className={fill === null ? "is-indeterminate" : undefined}
            style={fill === null ? undefined : { transform: `scaleX(${fill})` }}
          />
        </div>
        <p className="loader-status" role="status" aria-live="polite">
          <span key={status}>{status}</span>
        </p>
      </div>
    </div>
  );
}
