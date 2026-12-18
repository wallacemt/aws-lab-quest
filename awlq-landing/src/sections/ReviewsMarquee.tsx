import { useEffect, useRef, useState } from "react";
import { useArt } from "../art";
import { ArtImage, Art, Sprite } from "../components/art";
import { useI18n } from "../i18n";
import { appLink, type LandingReview, type LandingReviewsSummary } from "../services/landing-api";
import { pausePageScroll } from "../smooth-scroll";

type Note = LandingReview | null;
const avatars = ["avatar1", "avatar2", "avatar3", "avatar4"] as const;

const papers = ["cream", "lilac", "sky", "peach"];

function NotePaper({ color }: { color: string }) {
  return <>
    <Art className="note-paper" name={`/art/v6/wall/note-${color}.png`} />
    <Art className="note-tape" name="/art/v6/wall/tape.png" />
  </>;
}

function WallNote({ review, copy = false }: { review: Note; copy?: boolean }) {
  const { t, date } = useI18n();
  if (!review) return <li className="wall-note wall-invite" aria-hidden={copy || undefined}>
    <NotePaper color="empty" />
    <p>{t("emptyReview")}</p>
    <a className="text-link" href={appLink("/avaliar")} target="_blank" rel="noopener noreferrer"
      tabIndex={copy ? -1 : undefined} aria-label={`${t("addMyReview")} · ${t("newTab")}`}>{t("addMyReview")}</a>
  </li>;

  const avatarIndex = Array.from(review.id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % avatars.length;
  return <li className="wall-note" aria-hidden={copy || undefined}>
    <NotePaper color={papers[avatarIndex]} />
    <figure>
      <span role="img" aria-label={t("stars", { n: review.rating })} className="wall-rating">
        {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
      </span>
      <blockquote lang={review.locale}>{review.text}</blockquote>
      <figcaption>
        {review.avatarUrl
          ? <ArtImage src={review.avatarUrl} alt="" width={44} height={44} referrerPolicy="no-referrer" />
          : <Art upgrade={avatars[avatarIndex]} />}
        <strong>{review.name}</strong>
        <span>@{review.name}</span>
        {review.createdAt && <time dateTime={review.createdAt}>{date.format(new Date(review.createdAt))}</time>}
      </figcaption>
    </figure>
  </li>;
}

function ReviewRail({ items, reversed = false }: { items: Note[]; reversed?: boolean }) {
  const { t } = useI18n();
  // Com poucos bilhetes, as duas linhas compartilham as notas, mas cada original só é lido uma vez.
  const row = items.filter((_, i) => i % 2 === Number(reversed));
  const sequence = items.length <= 6 ? [...row, ...items.filter((_, i) => i % 2 !== Number(reversed))] : row;
  const size = sequence.length * Math.ceil(6 / sequence.length);
  return <div className={`landing-reviews-window${reversed ? " is-reversed" : ""}`}
    role="region" aria-label={t("reviewRail", { n: reversed ? 2 : 1 })}>
    <div className="landing-reviews-track" style={{ animationDuration: `${size * 9}s` }}>
      {[0, 1].map(group => <ul key={group} aria-hidden={group === 1 || undefined}>
        {Array.from({ length: size }, (_, i) =>
          <WallNote key={i} review={sequence[i % sequence.length]} copy={group === 1 || i >= row.length} />)}
      </ul>)}
    </div>
  </div>;
}

function ReviewWall({ reviews, onClose }: { reviews: LandingReview[]; onClose: () => void }) {
  const { t, number } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const resume = pausePageScroll();
    dialog.showModal();
    return () => {
      dialog.close();
      resume();
    };
  }, []);

  return <dialog ref={ref} className="review-wall" role="dialog" aria-modal="true" aria-labelledby="wall-title"
    aria-describedby="wall-count" data-lenis-prevent onCancel={onClose}
    onKeyDown={event => {
      if (event.key !== "Tab") return;
      const first = event.currentTarget.querySelector("button");
      const last = event.currentTarget.querySelector("a");
      if (event.target === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="wall-panel">
      <Art className="wall-frame" name="/art/v6/wall/modal-frame.png" />
      <header>
        <div>
          <h2 id="wall-title">{t("wallTitle")}</h2>
          <p id="wall-count">{t(reviews.length === 1 ? "wallSingle" : "wallCount", { n: number.format(reviews.length) })}</p>
        </div>
        <button type="button" aria-label={t("closeWall")} onClick={onClose}>×</button>
      </header>
      <ul className="wall-grid" tabIndex={0} aria-labelledby="wall-title">
        {reviews.map(review => <WallNote key={review.id} review={review} />)}
        <WallNote review={null} />
      </ul>
    </div>
  </dialog>;
}

export function ReviewsMarquee({ reviews, summary }: { reviews: LandingReview[]; summary?: LandingReviewsSummary }) {
  const { t, number, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const art = useArt();
  const quill = art("quill"), stars = art("stars"), starsPop = art("starsPop");
  const average = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const score = summary?.average == null ? null : Math.round(summary.average * 2);
  const notes = [...reviews, null];
  return (
    <section className="section landing-reviews" id="depoimentos" aria-labelledby="reviews-title">
      <div className="shell review-heading">
        <div>
          <h2 id="reviews-title">{t("depoimentos")}</h2>
          {summary && <p className="lede">
            {stars.name && score !== null && <span className="review-score-stars" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => <Sprite key={index} name={stars.name!}
                frame={score >= 2 * (index + 1) ? 0 : score === 2 * index + 1 ? 1 : 2} />)}
            </span>} {summary.average != null && <><strong>{average.format(summary.average)}/5</strong> · </>}
            {t(summary.count === 1 ? "reviewSingle" : "reviewCount", { n: number.format(summary.count) })}
          </p>}
        </div>
        <div className="actions">
          <button ref={trigger} type="button" className="pixel-button pixel-button-ghost" aria-haspopup="dialog"
            onClick={() => setOpen(true)}>{t("viewWall")}</button>
          <a className="pixel-button review-write" href={appLink("/avaliar")} target="_blank" rel="noopener noreferrer" data-cursor="pointer"
            aria-label={`${t("writeReview")} · ${t("newTab")}`}>
            {starsPop.name && <Sprite name={starsPop.name} className="review-star-pop" />}
            {quill.name && <Sprite name={quill.name} width={48} columns={6} duration={720} />}
            {t("writeReview")}
          </a>
        </div>
      </div>
      <div className="review-rails">
        {reviews.length ? <>
          <ReviewRail items={notes} />
          <ReviewRail items={notes} reversed />
        </> : <ul className="wall-empty"><WallNote review={null} /></ul>}
      </div>
      {open && <ReviewWall reviews={reviews} onClose={() => {
        setOpen(false);
        requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
      }} />}
    </section>
  );
}
