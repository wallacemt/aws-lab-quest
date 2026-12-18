import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { LoadingScreen } from "./components/LoadingScreen";
import { BackToTop } from "./components/BackToTop";
import { Nav } from "./components/Nav";
import { useLandingData } from "./hooks/useLandingData";
import { initSmoothScroll, ScrollTrigger } from "./smooth-scroll";
import { Hero } from "./sections/Hero";
import { enterLanding } from "./intro";
import { useI18n } from "./i18n";

const Journey = lazy(() => import("./story/Journey").then(({ Journey }) => ({ default: Journey })));
const Companion = lazy(() => import("./story/Companion").then(({ Companion }) => ({ default: Companion })));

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
  const { data, loading, progress, hasData } = useLandingData();
  const { t } = useI18n();
  const [entered, setEntered] = useState(false);
  const cursor = useRef<QuestCursor | undefined>(undefined);
  const landing = useRef<HTMLDivElement>(null);
  const loadingScreen = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const questCursor = window.AwsQuestCursor?.init({ baseUrl: "/cursor/assets/" });
    cursor.current = questCursor;
    return () => { questCursor?.destroy(); cursor.current = undefined; };
  }, []);

  useEffect(() => { cursor.current?.setLoading(!entered); }, [entered]);

  useEffect(() => {
    const loader = loadingScreen.current?.querySelector<HTMLElement>(".loading-screen");
    if (landing.current && loader) return enterLanding(landing.current, loader, () => setEntered(true));
  }, []);

  useEffect(() => {
    if (!entered) return;
    const stop = initSmoothScroll();
    let frame = 0;
    const initialHash = window.location.hash.slice(1);
    let restoreAnchor = Boolean(initialHash);
    function refresh() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const anchor = restoreAnchor && document.getElementById(initialHash);
        if (anchor) { restoreAnchor = false; anchor.scrollIntoView(); }
        ScrollTrigger.refresh();
      });
    }
    const observer = new ResizeObserver(refresh);
    observer.observe(document.body);
    refresh();
    return () => { stop(); cancelAnimationFrame(frame); observer.disconnect(); };
  }, [entered]);

  return (
    <div className="page" aria-busy={!entered}>
      <div ref={landing} className={`landing${entered ? " is-entered" : ""}`} inert={!entered}>
        <a className="skip-link pixel-button" href="#conteudo" data-cursor="pointer">{t("skip")}</a>
        <Nav levels={data.levels} entered={entered} />
        <main id="conteudo" tabIndex={-1}>
          <Hero entered={entered} />
          {entered && <Suspense><Journey data={data} hasData={hasData} /></Suspense>}
        </main>
        {entered && <Suspense><Companion /><BackToTop /></Suspense>}
      </div>
      {!entered && <div ref={loadingScreen}><LoadingScreen ready={!loading} progress={progress} /></div>}
    </div>
  );
}
