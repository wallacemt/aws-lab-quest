import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useI18n, type Message } from "../i18n";
import { appLink, type LandingFlashcard, type LandingLibraryItem } from "../services/landing-api";
import { PixelArrow } from "./shared/CtaButton";
import { Icon, Nimbo, type IconName } from "./shared/Sprite";
import { useActProgress } from "./shared/useActProgress";

const ASKS = [
  ["v9MentorAsk1", "v9MentorAnswer1"],
  ["v9MentorAsk2", "v9MentorAnswer2"],
  ["v9MentorAsk3", "v9MentorAnswer3"],
] satisfies [Message, Message][];
type Tab = "library" | "flashcards" | "mentor";
const TABS: { key: Tab; icon: IconName; label: Message; path: string; cta: Message }[] = [
  {
    key: "library",
    icon: "library",
    label: "v9Library",
    path: "/biblioteca",
    cta: "v9TowerLibraryCta",
  },
  {
    key: "flashcards",
    icon: "flashcards",
    label: "v9TowerFlashcards",
    path: "/flashcards",
    cta: "v9TowerFlashCta",
  },
  { key: "mentor", icon: "mentor", label: "v9Mentor", path: "/mentor", cta: "v9TowerMentorCta" },
];

/**
 * Torre do Saber: Biblioteca, Flashcards e Mentor numa só cena. O scroll passa pelas três abas;
 * clicar numa aba assume o controle. Biblioteca e flashcards são dados reais da API — sem dados,
 * a aba some. O Mentor é uma conversa roteirizada (a IA não é chamada na landing).
 */
export function ActTower({
  library,
  flashcards,
}: {
  library: LandingLibraryItem[];
  flashcards: LandingFlashcard[];
}) {
  const { t, number } = useI18n();
  const track = useRef<HTMLElement>(null);
  const hasLibrary = library.length > 0,
    hasCards = flashcards.length > 0;
  const tabs = useMemo(
    () => TABS.filter(({ key }) => key === "mentor" || (key === "library" ? hasLibrary : hasCards)),
    [hasLibrary, hasCards],
  );
  const [scrollTab, setScrollTab] = useState<Tab>(tabs[0].key);
  const [picked, setPicked] = useState<Tab>();
  const active = picked ?? scrollTab;

  const onProgress = useCallback(
    (progress: number) => {
      const index = Math.min(tabs.length - 1, Math.floor(progress * tabs.length));
      setScrollTab((current) => (current === tabs[index].key ? current : tabs[index].key));
    },
    [tabs],
  );
  useActProgress(track, onProgress);

  const tab = tabs.find(({ key }) => key === active) ?? tabs[0];
  return (
    <section
      ref={track}
      id="torre"
      className="act tower"
      data-act="tower"
      data-tab={active}
      data-nav="light"
      aria-labelledby="tower-title"
      style={{ "--tabs": tabs.length } as CSSProperties}
    >
      <div className="act-stage tower-stage">
        <div className="v10-scene" aria-hidden="true">
          <picture>
            <source
              media="(max-width: 760px)"
              srcSet="/art/v9/scenes/knowledge-tower-mobile.webp"
              width={1536}
              height={2752}
            />
            <img
              src="/art/v9/scenes/knowledge-tower.webp"
              width={2752}
              height={1536}
              alt=""
              loading="lazy"
              decoding="async"
            />
          </picture>
          {/* o Nimbo senta na poltrona da arte quando a aba do Mentor está aberta */}
          <img
            className="tower-nimbo"
            src="/art/v9/scenes/nimbo-armchair-talk.webp"
            width={256}
            height={256}
            alt=""
            loading="lazy"
          />
          <i className="tower-lamp" />
        </div>
        <div className="tower-panel">
          <p className="act-tag act-pixel">{t("v9TowerTag")}</p>
          <h2 id="tower-title" className="tower-title">
            {t("v9TowerTitle")}
          </h2>
          <div className="tower-tabs" role="tablist" aria-label={t("v9TowerTag")}>
            {tabs.map(({ key, icon, label }) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`tower-tab-${key}`}
                aria-controls="tower-view"
                aria-selected={key === active}
                className="tower-tab"
                data-cursor="pointer"
                onClick={() => setPicked(key)}
              >
                <Icon name={icon} size={22} />
                <span>{t(label)}</span>
              </button>
            ))}
          </div>
          <div
            id="tower-view"
            className="tower-view"
            role="tabpanel"
            aria-labelledby={`tower-tab-${tab.key}`}
            key={tab.key}
          >
            {tab.key === "library" && (
              <ul className="tower-shelf">
                {library.slice(0, 6).map((item, index) => (
                  <li
                    key={item.id}
                    className="tower-book"
                    style={{ "--i": index } as CSSProperties}
                  >
                    <span className="tower-book-type act-pixel">{item.type}</span>
                    <b>{item.title}</b>
                    <small>
                      {[
                        item.category,
                        item.accessCount
                          ? t("v9TowerViews").replace("{n}", number.format(item.accessCount))
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </li>
                ))}
              </ul>
            )}
            {tab.key === "flashcards" && <FlashDeck cards={flashcards} />}
            {tab.key === "mentor" && <MentorChat />}
          </div>
          <a className="act-secondary" href={appLink(tab.path)} data-cursor="pointer">
            <span>{t(tab.cta)}</span>
            <PixelArrow />
          </a>
        </div>
      </div>
    </section>
  );
}

function FlashDeck({ cards }: { cards: LandingFlashcard[] }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const finished = index >= cards.length;
  const next = () => {
    setFlipped(false);
    setIndex((value) => value + 1);
  };

  if (finished)
    return (
      <div className="tower-deck-done">
        <Nimbo pose="cheer" size={72} />
        <p>{t("v9TowerFlashDone")}</p>
        <button type="button" className="tower-link" onClick={() => setIndex(0)}>
          {t("v9TowerFlashAgain")}
        </button>
      </div>
    );
  const card = cards[index];
  return (
    <div className="tower-deck">
      <p className="tower-count act-pixel">
        {index + 1} / {cards.length}
        <span>{card.service}</span>
      </p>
      <div className="tower-stack">
        {cards.slice(index + 1, index + 3).map((rest, depth) => (
          <span
            key={rest.id}
            className="tower-card-back"
            style={{ "--depth": depth + 1 } as CSSProperties}
          />
        ))}
        <button
          type="button"
          className="tower-card"
          data-flipped={flipped}
          onClick={() => setFlipped((value) => !value)}
          aria-label={flipped ? card.back : `${card.front} — ${t("v9TowerFlip")}`}
          data-cursor="pointer"
        >
          <span className="tower-face tower-front">
            {card.front}
            <small>{t("v9TowerFlip")}</small>
          </span>
          <span className="tower-face tower-back" aria-hidden={!flipped}>
            {card.back}
          </span>
        </button>
      </div>
      <button type="button" className="tower-link" onClick={next} disabled={!flipped}>
        {t("v9TowerNext")}
      </button>
    </div>
  );
}

function MentorChat() {
  const { t } = useI18n();
  const [ask, setAsk] = useState<number>();
  const [typed, setTyped] = useState(0);
  const answer = ask === undefined ? "" : t(ASKS[ask][1]);

  useEffect(() => {
    if (!answer) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(answer.length);
      return;
    }
    setTyped(0);
    const timer = setInterval(
      () =>
        setTyped((value) => {
          if (value >= answer.length) {
            clearInterval(timer);
            return value;
          }
          return value + 2;
        }),
      18,
    );
    return () => clearInterval(timer);
  }, [answer]);

  return (
    <div className="tower-chat">
      <div className="tower-bubble tower-bot">
        <Nimbo pose="wave" size={40} />
        <p>{t("v9MentorHello")}</p>
      </div>
      {ask !== undefined && (
        <>
          <p className="tower-bubble tower-me">{t(ASKS[ask][0])}</p>
          <div className="tower-bubble tower-bot" aria-live="polite">
            <Nimbo pose="read" size={40} />
            <p>
              {answer.slice(0, typed)}
              <i className="tower-caret" hidden={typed >= answer.length} />
            </p>
          </div>
        </>
      )}
      <div className="tower-asks">
        {ASKS.map(([question], index) => (
          <button
            key={question}
            type="button"
            className="tower-ask"
            aria-pressed={ask === index}
            onClick={() => setAsk(index)}
            data-cursor="pointer"
          >
            {t(question)}
          </button>
        ))}
      </div>
      <p className="tower-note">{t("v9AppSample")}</p>
    </div>
  );
}
