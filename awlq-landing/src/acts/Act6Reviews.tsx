import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { useI18n } from "../i18n";
import { appLink, type LandingReview, type LandingReviewsSummary } from "../services/landing-api";
import { PixelArrow } from "./shared/CtaButton";
import { useActProgress } from "./shared/useActProgress";
import { ReviewAvatar, ReviewBoard, ReviewStars } from "./ReviewBoard";

// Seis vagas na área vazia da cortiça de notice-board.webp (centro da nota, em % da arte).
const SLOTS = [
  [34, 45],
  [49.5, 43],
  [64, 45.5],
  [34.5, 70],
  [49.5, 71.5],
  [64, 69],
] as const;
const TILT = [-3, 2, -1.5, 2.5, -2, 1.5];
const PAPER = ["#fff3d6", "#efe1ff", "#dff0ff", "#ffe3d3", "#e8f7dc"];
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/**
 * Ato 6 — quadro de recados. A média real sobe com as estrelas e os depoimentos reais são
 * pregados um a um na cortiça (no celular, viram uma pilha). No desktop dá para arrastar os
 * recados; clicar abre o mural completo. A caixa de correio da arte leva para /avaliar.
 */
export function Act6Reviews({
  reviews,
  summary,
}: {
  reviews: LandingReview[];
  summary?: LandingReviewsSummary;
}) {
  const { t, number, lang } = useI18n();
  const track = useRef<HTMLElement>(null);
  const score = useRef<HTMLElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const drag = useRef({ x: 0, y: 0, dx: 0, dy: 0, moved: false, front: 2 });
  const [open, setOpen] = useState(false);
  const notes = [...reviews]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, SLOTS.length - 1);
  const average = summary?.average ?? null;
  const decimal = useMemo(
    () => new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    [lang],
  );
  const total = notes.length + 1;

  const onProgress = useCallback(
    (progress: number) => {
      const node = track.current;
      if (!node) return;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const eased = 1 - (1 - (still ? 1 : clamp(progress / 0.25))) ** 3;
      if (average !== null) {
        node.style.setProperty("--score", ((eased * average) / 5).toFixed(3));
        if (score.current) score.current.textContent = decimal.format(eased * average);
      }
      const pinned = still ? total : Math.floor(clamp((progress - 0.1) / 0.74) * total + 0.35);
      node.querySelectorAll<HTMLElement>(".act6-note").forEach((note, index) => {
        note.dataset.on = String(index < pinned);
        note.style.setProperty("--depth", String(Math.max(0, pinned - 1 - index)));
      });
      if (counter.current)
        counter.current.textContent = `${number.format(Math.max(1, pinned))} / ${number.format(total)}`;
    },
    [average, decimal, number, total],
  );
  useActProgress(track, onProgress);

  const openBoard = () => setOpen(true);
  // Arrastar só com mouse/caneta: no toque o gesto é rolar a página.
  const onDown = (event: PointerEvent<HTMLLIElement>) => {
    if (
      event.pointerType === "touch" ||
      event.button !== 0 ||
      (event.target as HTMLElement).closest("a")
    )
      return;
    const note = event.currentTarget;
    const style = getComputedStyle(note);
    drag.current = {
      ...drag.current,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      dx: parseFloat(style.getPropertyValue("--dx")) || 0,
      dy: parseFloat(style.getPropertyValue("--dy")) || 0,
    };
    note.setPointerCapture(event.pointerId);
    note.style.zIndex = String(++drag.current.front);
  };
  const onMove = (event: PointerEvent<HTMLLIElement>) => {
    const note = event.currentTarget;
    if (!note.hasPointerCapture(event.pointerId)) return;
    const state = drag.current;
    const x = event.clientX - state.x,
      y = event.clientY - state.y;
    if (!state.moved && Math.hypot(x, y) < 5) return;
    state.moved = true;
    note.dataset.drag = "true";
    const board = note.parentElement!.getBoundingClientRect();
    note.style.setProperty(
      "--dx",
      `${clamp(state.dx + x, -board.width * 0.2, board.width * 0.2)}px`,
    );
    note.style.setProperty(
      "--dy",
      `${clamp(state.dy + y, -board.height * 0.25, board.height * 0.2)}px`,
    );
  };
  const onUp = (event: PointerEvent<HTMLLIElement>) => {
    const note = event.currentTarget;
    if (!note.hasPointerCapture(event.pointerId)) return;
    note.releasePointerCapture(event.pointerId);
    delete note.dataset.drag;
    if (drag.current.moved)
      note.style.setProperty("--r", `${(Math.random() * 6 - 3).toFixed(1)}deg`);
    else if (!note.classList.contains("act6-invite")) openBoard();
  };

  return (
    <section
      ref={track}
      id="depoimentos"
      className="act act6"
      data-act="6"
      data-nav="light"
      aria-labelledby="depoimentos-title"
    >
      <div className="act-stage act6-stage">
        <header className="act6-head">
          <p className="act-tag act-pixel">{t("v9ReviewsTag")}</p>
          <h2 id="depoimentos-title" className="act6-title">
            {t("v9ReviewsTitle")}
          </h2>
          {summary && summary.count > 0 && (
            <p className="act6-score">
              {average !== null && (
                <>
                  <span
                    className="act6-stars"
                    role="img"
                    aria-label={t("stars", { n: decimal.format(average) })}
                  >
                    <span aria-hidden="true">★★★★★</span>
                    <span aria-hidden="true">★★★★★</span>
                  </span>
                  <strong>
                    <span ref={score}>{decimal.format(average)}</span>/5
                  </strong>
                </>
              )}
              <span>
                {t(summary.count === 1 ? "reviewSingle" : "reviewCount", {
                  n: number.format(summary.count),
                })}
              </span>
            </p>
          )}
          <div className="act6-ctas">
            <a
              className="act-secondary"
              href={appLink("/avaliar")}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="pointer"
              aria-label={`${t("writeReview")} · ${t("newTab")}`}
            >
              <span>{t("writeReview")}</span>
              <PixelArrow />
            </a>
            {reviews.length > 0 && (
              <button
                ref={trigger}
                type="button"
                className="act-secondary"
                aria-haspopup="dialog"
                onClick={openBoard}
              >
                <span>{t("v9ReadAll")}</span>
                <PixelArrow />
              </button>
            )}
          </div>
        </header>
        <div className="act6-board">
          <img
            src="/art/v9/scenes/notice-board.webp"
            width={2752}
            height={1536}
            alt=""
            loading="lazy"
            decoding="async"
          />
          <ul className="act6-notes" aria-label={t("depoimentos")}>
            {notes.map((review, index) => (
              <li
                key={review.id}
                className="act6-note"
                data-cursor="pointer"
                title={t("v9DragHint")}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                style={
                  {
                    left: `${SLOTS[index][0]}%`,
                    top: `${SLOTS[index][1]}%`,
                    "--r": `${TILT[index]}deg`,
                    "--paper": PAPER[index % PAPER.length],
                  } as CSSProperties
                }
              >
                {/* foto "polaroid" presa no canto, sempre reta na tela: nítida mesmo com o bilhete inclinado */}
                <span className="act6-photo">
                  <ReviewAvatar review={review} size={64} />
                </span>
                <figure>
                  <ReviewStars rating={review.rating} />
                  <blockquote lang={review.locale}>{review.text}</blockquote>
                  <figcaption>
                    <span>@{review.name}</span>
                  </figcaption>
                </figure>
              </li>
            ))}
            <li
              className="act6-note act6-invite"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              style={
                {
                  left: `${SLOTS[notes.length][0]}%`,
                  top: `${SLOTS[notes.length][1]}%`,
                  "--r": `${TILT[notes.length]}deg`,
                } as CSSProperties
              }
            >
              <p>{t(reviews.length ? "v9ReviewsInvite" : "emptyReview")}</p>
              <a
                href={appLink("/avaliar")}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="pointer"
                aria-label={`${t("addMyReview")} · ${t("newTab")}`}
              >
                {t("addMyReview")}
              </a>
            </li>
          </ul>
          {/* caixa de correio da arte: "poste" sua avaliação */}
          <a
            className="act6-mailbox"
            href={appLink("/avaliar")}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="pointer"
            aria-label={`${t("v9Mailbox")} · ${t("newTab")}`}
          >
            <span className="act6-mailbox-tip" aria-hidden="true">
              {t("v9Mailbox")}
            </span>
          </a>
        </div>
        {reviews.length > 0 && (
          <span ref={counter} className="act6-counter act-pixel" aria-hidden="true" />
        )}
      </div>
      {open && (
        <ReviewBoard
          summary={summary}
          onClose={() => {
            setOpen(false);
            requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
          }}
        />
      )}
    </section>
  );
}
