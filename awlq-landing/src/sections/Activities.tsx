import { useI18n } from "../i18n";
import { useRef, useState, type ReactNode } from "react";
import { Art, Sprite } from "../components/art";
import { useInView } from "../hooks/useInView";
import { appLink, type LandingFeature, type LandingLibraryItem } from "../services/landing-api";
import { anchors } from "../story/anchors";
import { reactWithNimbo } from "../story/reaction";

function FeatureLink({ feature, fallback, children }: { feature?: LandingFeature; fallback: string; children: ReactNode }) {
  return <a className="text-link" href={appLink(feature?.href ?? fallback)} data-cursor="pointer">{children} ↗</a>;
}

function getFeature(features: LandingFeature[], key: string) {
  return features.find((feature) => feature.key === key);
}

export function Review({ features }: { features: LandingFeature[] }) {
  const { t } = useI18n();
  const flashcards = getFeature(features, "flashcards");
  return (
    <div className="shell chapter-body activity review-activity">
      <div className="review-copy">
        <h3>{t("reviewTitle")}</h3>
        <p>{t("reviewDesc")}</p>
        <ul className="flash-benefits">
          <li><Art className="flash-mark" name="/art/v6/flashcards/repeat-loop.png" />{t("flashBenefitSpaced")}</li>
          <li><Art className="flash-mark" name="/art/v6/flashcards/target-miss.png" />{t("flashBenefitErrors")}</li>
          <li><Art className="flash-mark" name="/art/v6/flashcards/brain-spark.png" />{t("flashBenefitMemory")}</li>
        </ul>
        <div className="actions flash-actions">
          <a className="pixel-button flash-primary" href={appLink(flashcards?.href ?? "/flashcards")} data-cursor="pointer">{t("flashPractice")}</a>
          <FeatureLink feature={getFeature(features, "revisao")} fallback="/revisao">{t("openReview")}</FeatureLink>
        </div>
      </div>
      <div className="review-demo">
        <div className="flash-deck">
          <Art className="flash-stack" name="/art/v6/flashcards/card-stack.png" />
          <button type="button" className="flash-card" aria-label={t("flip")} data-cursor="pointer">
            <span className="flash-card-inner">
              <span className="flash-face flash-front" aria-hidden="true">
                <Art className="flash-paper" name="/art/v6/flashcards/card-front.png" />
                <span className="pixel-label">{t("cardQuestion")}</span>
                <strong>Amazon S3</strong>
                <span>{t("objectQuestion")}</span>
              </span>
              <span className="flash-face flash-back" aria-hidden="true">
                <Art className="flash-paper" name="/art/v6/flashcards/card-back.png" />
                <span className="pixel-label">{t("cardAnswer")}</span>
                <strong>{t("objectStorage")}</strong>
                <span>{t("objectAnswer")}</span>
              </span>
            </span>
          </button>
        </div>
        <p className="flash-caption">{t("flashCaption")}</p>
      </div>
    </div>
  );
}

export function Mentor({ feature }: { feature?: LandingFeature }) {
  const { t } = useI18n();
  const bubble = useRef<HTMLDivElement>(null);
  const [asked, setAsked] = useState(false);
  const [thinking, setThinking] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const visible = useInView(root);
  return (
    <div ref={root} className="shell chapter-body activity mentor-demo">
      <div>
        <h3>{t("mentorTitle")}</h3>
        <p>{feature?.description ?? t("mentorDesc")}</p>
        <FeatureLink feature={feature} fallback="/mentor">{t("mentorOpen")}</FeatureLink>
      </div>
      <div className="mentor-scene">
        <Sprite name={`mentor/owl-${thinking ? "think" : asked ? "talk" : "idle"}`} width={160} columns={6}
          duration={visible ? 600 : 0} className="mentor-owl"
          onFrame={(sheet, frame) => {
            const offset = (anchors[sheet]?.[frame]?.[1] ?? 0) - (anchors["mentor/owl-idle"][0]?.[1] ?? 0);
            if (bubble.current) bubble.current.style.transform = `translateY(${Math.round(offset / 2)}px)`;
          }} />
        <div ref={bubble} className="mentor-bubble pixel-frame">
          <p className="pixel-label">{t("conversation")}</p>
          <p aria-live="polite">{asked ? t("mentorAnswer") : t("mentorQuestion")}</p>
          {!asked && <button className="pixel-button" type="button" data-cursor="pointer" onPointerEnter={() => setThinking(true)}
            onPointerLeave={() => setThinking(false)} onFocus={() => setThinking(true)} onBlur={() => setThinking(false)}
            onClick={() => { setAsked(true); setThinking(false); reactWithNimbo("talk"); }}>{t("seeAnswer")}</button>}
          {thinking && <Sprite name="mentor/typing-dots" width={64} height={32} columns={3} duration={300} className="mentor-dots" />}
        </div>
      </div>
    </div>
  );
}

export function Ranking({ feature, users }: { feature?: LandingFeature; users?: number }) {
  const { t, number } = useI18n();
  return (
    <div className="shell chapter-body activity ranking-demo">
      <div>
        <h3>{t("rankingTitle")}</h3>
        <p>{feature?.description ?? t("rankingDesc")}</p>
        {users !== undefined && <p>{t("activeUsers", { n: number.format(users) })}</p>}
        <FeatureLink feature={feature} fallback="/leaderboard">{t("openRanking")}</FeatureLink>
      </div>
      <figure className="activity-scene ranking-scene">
        <Art className="ranking-podium" name="ranking/podium" width={1000} height={600} />
        <div className="ranking-rivals">{["amber", "mint", "pink"].map((color) => <Art key={color} name={`ranking/rival-${color}`} width={128} height={128} />)}</div>
        <Sprite name="ranking/crown-spin" width={96} columns={6} duration={600} className="ranking-crown" />
        <figcaption>{t("podium")}</figcaption>
      </figure>
    </div>
  );
}

export function Library({ features, items }: { features: LandingFeature[]; items: LandingLibraryItem[] }) {
  const { t } = useI18n();
  return (
    <section className="section library-section" aria-labelledby="library-title" id="biblioteca">
      <div className="shell activity">
        <div>
          <h2 id="library-title">{t("library")}</h2>
          <p className="lede">{t("libraryDesc")}</p>
          <div className="actions">
            <FeatureLink feature={getFeature(features, "biblioteca")} fallback="/biblioteca">{t("openLibrary")}</FeatureLink>
            <FeatureLink feature={getFeature(features, "noticias")} fallback="/noticias">{t("openNews")}</FeatureLink>
          </div>
        </div>
        <div className="activity-scene library-scene">
          <Art name="library/bookshelf" width={1400} height={600} />
          <Sprite name="library/book-open" width={128} columns={6} duration={600} />
          <Sprite name="library/newspaper" width={160} columns={6} duration={600} />
        </div>
        <ul className="library-items" aria-label={t("library")}>
          {items.slice(0, 8).map((item) => <li key={item.id}>
            <a href={appLink("/biblioteca")} target="_blank" rel="noopener noreferrer">
              <strong>{item.title}</strong><span>{[item.type, item.authorName].filter(Boolean).join(" · ")}</span>
              {item.category && <span>{item.category}</span>}
              {item.description && <span>{item.description}</span>}
            </a>
          </li>)}
          {!items.length && <li className="library-items-empty">{t("libraryDesc")}</li>}
        </ul>
      </div>
    </section>
  );
}
