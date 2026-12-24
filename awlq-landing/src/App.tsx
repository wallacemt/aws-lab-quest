import { useCallback, useEffect, useRef, useState } from "react";
import { LoadingScreen } from "./components/LoadingScreen";
import { LOADER_PHASES, LoadingWave, type LoaderPhase } from "./components/LoadingWave";
import { useLoadingGate } from "./loading/useLoadingGate";
import { BackToTop } from "./components/BackToTop";
import { Nav } from "./components/Nav";
import { useLandingData } from "./hooks/useLandingData";
import { initSmoothScroll, ScrollTrigger } from "./smooth-scroll";
import { Act1Street } from "./acts/Act1Street";
import { Act2Manifesto } from "./acts/Act2Manifesto";
import { Act3Numbers } from "./acts/Act3Numbers";
import { Act4App } from "./acts/Act4App";
import { Act5Progress } from "./acts/Act5Progress";
import { ActLabs } from "./acts/ActLabs";
import { ActTower } from "./acts/ActTower";
import { NightFooter } from "./acts/NightFooter";
import { Act6Reviews } from "./acts/Act6Reviews";
import { Act7Closing } from "./acts/Act7Closing";
import { TimeBridge } from "./acts/shared/TimeBridge";
import { useI18n } from "./i18n";

interface QuestCursor {
  setLoading(value: boolean): void;
  destroy(): void;
}

declare global {
  interface Window {
    AwsQuestCursor?: { init(options: { baseUrl: string }): QuestCursor };
  }
}

export function App() {
  const { data, loading, progress } = useLandingData();
  const { t } = useI18n();
  const { ready, mountedAt } = useLoadingGate(!loading);
  const [phase, setPhase] = useState<LoaderPhase>("loading");
  // As fases só avançam: StrictMode ou callbacks repetidos não fazem o loader voltar.
  const advance = useCallback(
    (next: LoaderPhase) =>
      setPhase((current) =>
        LOADER_PHASES.indexOf(next) > LOADER_PHASES.indexOf(current) ? next : current,
      ),
    [],
  );
  const reached = (target: LoaderPhase) =>
    LOADER_PHASES.indexOf(phase) >= LOADER_PHASES.indexOf(target);
  const revealed = reached("revealed"),
    entered = reached("uncovering"),
    done = reached("done");
  const cursor = useRef<QuestCursor | undefined>(undefined);

  useEffect(() => {
    const questCursor = window.AwsQuestCursor?.init({ baseUrl: "/cursor/assets/" });
    cursor.current = questCursor;
    return () => {
      questCursor?.destroy();
      cursor.current = undefined;
    };
  }, []);

  useEffect(() => {
    cursor.current?.setLoading(!entered);
  }, [entered]);

  useEffect(() => {
    if (!done) return;
    const stop = initSmoothScroll();
    let frame = 0;
    const initialHash = window.location.hash.slice(1);
    let restoreAnchor = Boolean(initialHash);
    function refresh() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const anchor = restoreAnchor && document.getElementById(initialHash);
        if (anchor) {
          restoreAnchor = false;
          anchor.scrollIntoView();
        }
        ScrollTrigger.refresh();
      });
    }
    const observer = new ResizeObserver(refresh);
    observer.observe(document.body);
    refresh();
    return () => {
      stop();
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [done]);

  return (
    <div className="page" aria-busy={!done}>
      <div
        className={`landing v9${revealed ? " is-revealed" : ""}${entered ? " is-entered" : ""}`}
        inert={!entered}
      >
        <a className="skip-link pixel-button" href="#conteudo" data-cursor="pointer">
          {t("skip")}
        </a>
        <Nav entered={entered} />
        <main id="conteudo" tabIndex={-1}>
          <Act1Street entered={entered} stats={data.stats} version={data.version} />
          <TimeBridge from="var(--street-exit)" to="var(--scene-desk-wall)" />
          <Act2Manifesto />
          {data.stats ? (
            <>
              <TimeBridge
                from="var(--scene-desk-wall)"
                to="var(--scene-day-top)"
                blend="dawn-day"
              />
              <Act3Numbers stats={data.stats} certifications={data.certifications} />
              <TimeBridge from="var(--scene-day-bottom)" to="var(--scene-library-top)" />
            </>
          ) : (
            <TimeBridge from="var(--scene-desk-wall)" to="var(--scene-library-top)" />
          )}
          <Act4App levels={data.levels} />
          <TimeBridge from="var(--scene-podium-bottom)" to="var(--scene-labs-top)" />
          <ActLabs />
          <TimeBridge
            from="var(--scene-labs-bottom)"
            to="var(--scene-tower-top)"
            blend="day-golden"
          />
          <ActTower library={data.library} flashcards={data.flashcards} />
          <TimeBridge from="var(--scene-tower-bottom)" to="var(--scene-trophy-top)" />
          <Act5Progress levels={data.levels} achievements={data.achievements} />
          <TimeBridge from="var(--scene-trophy-bottom)" to="var(--scene-board-top)" />
          <Act6Reviews reviews={data.reviews} summary={data.reviewsSummary} />
          <TimeBridge
            from="var(--scene-board-bottom)"
            to="var(--scene-cafe-top)"
            blend="golden-dusk"
          />
          <Act7Closing stats={data.stats} certifications={data.certifications} />
          <NightFooter version={data.version} stats={data.stats} />
        </main>
        {entered && <BackToTop />}
      </div>
      {!done && (
        <div className="loader v9">
          {!reached("covered") && (
            <LoadingScreen settled={!loading} progress={progress} mountedAt={mountedAt} />
          )}
          <LoadingWave play={ready} onPhase={advance} />
        </div>
      )}
    </div>
  );
}
