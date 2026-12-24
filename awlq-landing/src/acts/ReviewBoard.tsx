import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type WheelEvent,
} from "react";
import { useI18n } from "../i18n";
import {
  appLink,
  loadReviewsPage,
  type LandingReview,
  type LandingReviewsSummary,
  type ReviewsPage,
} from "../services/landing-api";
import { pausePageScroll } from "../smooth-scroll";
import { PixelArrow } from "./shared/CtaButton";
import { Nimbo } from "./shared/Sprite";

const PAPER = ["#fff3d6", "#efe1ff", "#dff0ff", "#ffe3d3", "#e8f7dc"];
const LONG = 260;

/** Foto do autor em boa resolução; sem foto (ou se falhar), o Nimbo entra no lugar. */
export function ReviewAvatar({ review, size }: { review: LandingReview; size: number }) {
  const [broken, setBroken] = useState(false);
  return review.avatarUrl && !broken ? (
    <img
      className="v9-avatar"
      src={review.avatarUrl}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      style={{ width: size, height: size }}
      onError={() => setBroken(true)}
    />
  ) : (
    <span
      className="v9-avatar is-fallback"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Nimbo pose="wave" size={Math.round(size * 0.9)} />
    </span>
  );
}

export function ReviewStars({ rating }: { rating: number }) {
  const { t } = useI18n();
  return (
    <span className="v9-stars" role="img" aria-label={t("stars", { n: rating })}>
      {"★".repeat(rating)}
      <i aria-hidden="true">{"★".repeat(5 - rating)}</i>
    </span>
  );
}

function ReviewCard({ review, index }: { review: LandingReview; index: number }) {
  const { t, date } = useI18n();
  const [open, setOpen] = useState(false);
  const long = review.text.length > LONG;
  return (
    <li
      className="v9-wall-card"
      style={
        {
          background: PAPER[index % PAPER.length],
          rotate: `${index % 2 ? 0.8 : -0.8}deg`,
          "--i": index,
        } as CSSProperties
      }
    >
      <header>
        <ReviewStars rating={review.rating} />
        {review.featured && <span className="v9-wall-featured act-pixel">{t("v9Featured")}</span>}
      </header>
      <blockquote lang={review.locale} data-open={!long || open}>
        {review.text}
      </blockquote>
      {long && (
        <button
          type="button"
          className="v9-wall-more"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {t(open ? "v9ReadLess" : "v9ReadMore")}
        </button>
      )}
      <footer>
        <ReviewAvatar review={review} size={40} />
        <span>
          <strong>@{review.name}</strong>
          {review.createdAt && (
            <time dateTime={review.createdAt}>{date.format(new Date(review.createdAt))}</time>
          )}
        </span>
      </footer>
    </li>
  );
}

/**
 * Canvas do mural: o conteúdo é maior que a janela e se explora arrastando (mouse, toque ou caneta),
 * com a roda do mouse ou com as setas do teclado. Solto com velocidade, ele desliza e desacelera.
 */
function WallCanvas({
  children,
  label,
  resetKey,
}: {
  children: ReactNode;
  label: string;
  resetKey: string;
}) {
  const { t } = useI18n();
  const view = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLUListElement>(null);
  const pos = useRef({ x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, t: 0, frame: 0, moved: false });
  const [hint, setHint] = useState(true);

  const apply = (x: number, y: number) => {
    const box = view.current,
      inner = sheet.current;
    if (!box || !inner) return;
    const maxX = Math.max(0, inner.offsetWidth - box.clientWidth),
      maxY = Math.max(0, inner.offsetHeight - box.clientHeight);
    const state = pos.current;
    state.x = Math.min(0, Math.max(-maxX, x));
    state.y = Math.min(0, Math.max(-maxY, y));
    inner.style.transform = `translate3d(${state.x}px, ${state.y}px, 0)`;
    box.dataset.edges = [
      state.x < 0 && "l",
      state.x > -maxX && "r",
      state.y < 0 && "t",
      state.y > -maxY && "b",
    ]
      .filter(Boolean)
      .join("");
  };
  const glide = () => {
    const state = pos.current;
    state.vx *= 0.92;
    state.vy *= 0.92;
    apply(state.x + state.vx, state.y + state.vy);
    if (Math.hypot(state.vx, state.vy) > 0.4) state.frame = requestAnimationFrame(glide);
  };

  // nova página/filtro: volta ao canto e recalcula as bordas
  useEffect(() => {
    cancelAnimationFrame(pos.current.frame);
    const inner = sheet.current;
    if (inner) inner.style.transition = "transform .45s cubic-bezier(.2, .8, .2, 1)";
    apply(0, 0);
    const id = setTimeout(() => {
      if (inner) inner.style.transition = "";
    }, 460);
    // cards chegando, "Ler mais" ou janela mudando de tamanho: recalcula limites e bordas
    const observer = new ResizeObserver(() => apply(pos.current.x, pos.current.y));
    if (inner) observer.observe(inner);
    if (view.current) observer.observe(view.current);
    return () => {
      clearTimeout(id);
      observer.disconnect();
    };
  }, [resetKey]);
  useEffect(() => () => cancelAnimationFrame(pos.current.frame), []);

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button, a")) return;
    cancelAnimationFrame(pos.current.frame);
    Object.assign(pos.current, {
      px: event.clientX,
      py: event.clientY,
      t: event.timeStamp,
      vx: 0,
      vy: 0,
      moved: false,
    });
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const state = pos.current;
    const dx = event.clientX - state.px,
      dy = event.clientY - state.py,
      dt = Math.max(1, event.timeStamp - state.t);
    state.vx = (dx / dt) * 16;
    state.vy = (dy / dt) * 16;
    Object.assign(state, { px: event.clientX, py: event.clientY, t: event.timeStamp });
    if (!state.moved && Math.hypot(dx, dy) > 2) {
      state.moved = true;
      event.currentTarget.dataset.dragging = "true";
      setHint(false);
    }
    apply(state.x + dx, state.y + dy);
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    delete event.currentTarget.dataset.dragging;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      pos.current.frame = requestAnimationFrame(glide);
  };
  const wheel = (event: WheelEvent<HTMLDivElement>) => {
    cancelAnimationFrame(pos.current.frame);
    apply(
      pos.current.x - (event.shiftKey ? event.deltaY : event.deltaX),
      pos.current.y - (event.shiftKey ? 0 : event.deltaY),
    );
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = {
      ArrowLeft: [80, 0],
      ArrowRight: [-80, 0],
      ArrowUp: [0, 80],
      ArrowDown: [0, -80],
    }[event.key];
    if (!step) return;
    event.preventDefault();
    apply(pos.current.x + step[0], pos.current.y + step[1]);
  };

  return (
    <div
      ref={view}
      className="v9-wall-canvas"
      tabIndex={0}
      role="region"
      aria-label={label}
      aria-roledescription={t("v9CanvasRole")}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onWheel={wheel}
      onKeyDown={key}
    >
      <ul ref={sheet} className="v9-wall-sheet">
        {children}
      </ul>
      {hint && (
        <span className="v9-wall-hint act-pixel" aria-hidden="true">
          ✋ {t("v9CanvasHint")}
        </span>
      )}
    </div>
  );
}

function SkeletonCard({ index }: { index: number }) {
  return (
    <li
      className="v9-wall-card is-skeleton"
      aria-hidden="true"
      style={{ "--i": index } as CSSProperties}
    >
      <i className="sk sk-stars" />
      <i className="sk" />
      <i className="sk" />
      <i className="sk sk-short" />
      <span className="sk-foot">
        <i className="sk sk-avatar" />
        <i className="sk sk-name" />
      </span>
    </li>
  );
}

/** Lista numerada curta: 1 … 4 5 6 … 12 */
function pageList(page: number, pages: number) {
  const keep = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  return [...keep]
    .sort((a, b) => a - b)
    .flatMap((n, i, all) => (i && n - all[i - 1] > 1 ? [0, n] : [n]));
}

/**
 * Mural completo: todas as avaliações públicas, paginadas pela API, com filtro por nota
 * (as barras da distribuição são os próprios filtros).
 */
export function ReviewBoard({
  summary,
  onClose,
}: {
  summary?: LandingReviewsSummary;
  onClose: () => void;
}) {
  const { t, number, lang } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(1);
  const [rating, setRating] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ data?: ReviewsPage; error?: boolean; loading: boolean }>({
    loading: true,
  });
  const [distribution, setDistribution] = useState<ReviewsPage["distribution"]>([]);
  const decimal = new Intl.NumberFormat(lang, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  useEffect(() => {
    const dialog = ref.current!;
    const resume = pausePageScroll();
    dialog.showModal();
    return () => {
      dialog.close();
      resume();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setState((previous) => ({ ...previous, loading: true, error: false }));
    loadReviewsPage(page, rating, controller.signal)
      .then((data) => {
        setState({ data, loading: false });
        if (!rating) setDistribution(data.distribution);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setState((previous) => ({ ...previous, loading: false, error: true }));
        void error;
      });
    return () => controller.abort();
  }, [page, rating, attempt]);

  const filter = (value: number | null) => {
    setRating(value);
    setPage(1);
  };
  const all = distribution.reduce((sum, item) => sum + item.count, 0) || summary?.count || 0;
  const { data, loading, error } = state;

  return (
    <dialog
      ref={ref}
      className="v9-wall"
      aria-labelledby="v9-wall-title"
      data-lenis-prevent
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="v9-wall-panel">
        <header className="v9-wall-head">
          <div className="v9-wall-score">
            <p className="act-tag act-pixel">{t("v9ReviewsTag")}</p>
            <h2 id="v9-wall-title">{t("wallTitle")}</h2>
            {summary?.average != null && (
              <p>
                <strong>{decimal.format(summary.average)}</strong>
                <ReviewStars rating={Math.round(summary.average)} />
              </p>
            )}
            <p className="v9-wall-count">
              {t(all === 1 ? "reviewSingle" : "reviewCount", { n: number.format(all) })}
            </p>
          </div>
          <div className="v9-wall-filters" role="group" aria-label={t("v9FilterLabel")}>
            <button type="button" aria-pressed={rating === null} onClick={() => filter(null)}>
              {t("v9FilterAll")}
            </button>
            {distribution.map((item) => (
              <button
                key={item.rating}
                type="button"
                aria-pressed={rating === item.rating}
                disabled={!item.count}
                onClick={() => filter(item.rating)}
                aria-label={`${t("stars", { n: item.rating })}: ${number.format(item.count)}`}
              >
                <span aria-hidden="true">{item.rating}★</span>
                <span className="v9-wall-bar" aria-hidden="true">
                  <i style={{ width: `${all ? (item.count / all) * 100 : 0}%` }} />
                </span>
                <span aria-hidden="true">{number.format(item.count)}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="v9-wall-close"
            aria-label={t("closeWall")}
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <div className="v9-wall-body" aria-busy={loading}>
          {error ? (
            <div className="v9-wall-state" role="alert">
              <p>{t("v9WallError")}</p>
              <button
                type="button"
                className="act-secondary"
                onClick={() => setAttempt(attempt + 1)}
              >
                <span>{t("v9Retry")}</span>
                <PixelArrow />
              </button>
            </div>
          ) : data && !data.reviews.length && !loading ? (
            <div className="v9-wall-state">
              <Nimbo pose="think" size={72} />
              <p>{t("v9WallEmptyFilter")}</p>
            </div>
          ) : (
            <WallCanvas label={t("wallTitle")} resetKey={`${page}-${rating}`}>
              {loading || !data
                ? Array.from({ length: data?.reviews.length || 8 }, (_, i) => (
                    <SkeletonCard key={`s${i}`} index={i} />
                  ))
                : data.reviews.map((review, index) => (
                    <ReviewCard key={`${page}-${review.id}`} review={review} index={index} />
                  ))}
            </WallCanvas>
          )}
        </div>

        <footer className="v9-wall-foot">
          {data && data.pages > 1 && (
            <nav className="v9-wall-pages" aria-label={t("v9Pagination")}>
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage(page - 1)}
                aria-label={t("v9Prev")}
              >
                ‹
              </button>
              {pageList(page, data.pages).map((n, i) =>
                n ? (
                  <button
                    key={n}
                    type="button"
                    aria-current={n === page ? "page" : undefined}
                    disabled={loading && n !== page}
                    onClick={() => setPage(n)}
                  >
                    {number.format(n)}
                  </button>
                ) : (
                  <span key={`gap${i}`} aria-hidden="true">
                    …
                  </span>
                ),
              )}
              <button
                type="button"
                disabled={page >= data.pages || loading}
                onClick={() => setPage(page + 1)}
                aria-label={t("v9Next")}
              >
                ›
              </button>
            </nav>
          )}
          <a
            className="v9-wall-write"
            href={appLink("/avaliar")}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="pointer"
            aria-label={`${t("writeReview")} · ${t("newTab")}`}
          >
            {t("writeReview")}
            <PixelArrow />
          </a>
        </footer>
      </div>
    </dialog>
  );
}
