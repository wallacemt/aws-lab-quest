import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "../i18n";
import { chapters } from "./chapters";
import { NimboSprite } from "./NimboSprite";

export function Chapter({ index, children, demo }: { index: number; children?: ReactNode; demo?: ReactNode }) {
  const { t } = useI18n();
  const number = index + 1;
  const chapter = chapters[index];
  const anchor = useRef<HTMLSpanElement>(null);
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setArrived(entry.isIntersecting), {
      rootMargin: "0px 0px -35% 0px", threshold: 0.5,
    });
    observer.observe(anchor.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <section className={`chapter chapter-${number}`} id={chapter.id} data-chapter={index} aria-labelledby={`chapter-title-${number}`}>
      <div className="chapter-stage">
        <div className="shell chapter-stage-inner">
          <div className="chapter-intro">
            <div className="chapter-sign pixel-frame">
              <p className="pixel-label readable-label">{t("chapter", { n: number })}</p>
              <h2 id={`chapter-title-${number}`}>{t(chapter.title)}</h2>
              <p className="chapter-line">{t(chapter.dialogue)}</p>
            </div>
            <div className="chapter-props" aria-hidden="true">
              <span ref={anchor} className="story-anchor"><NimboSprite pose={chapter.poses[arrived ? 1 : 0]} level={chapter.level} /></span>
            </div>
          </div>
          {demo}
        </div>
      </div>
      {children}
    </section>
  );
}
