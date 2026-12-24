import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useI18n } from "../../i18n";
import { Icon, type IconName } from "./Sprite";
import { PixelArrow } from "./CtaButton";

type Preview = { title: string; description: string; icon: IconName; href: string };

const clamp = (value: number, lower: number, upper: number) =>
  Math.min(Math.max(lower, value), Math.max(lower, upper));

function placeTooltip(card: HTMLElement, anchor: HTMLElement, copy: HTMLElement, animate: boolean) {
  const style = getComputedStyle(card);
  const edge = Number.parseFloat(style.getPropertyValue("--tip-edge"));
  const gap = Number.parseFloat(style.getPropertyValue("--tip-gap"));
  const rail = Number.parseFloat(style.getPropertyValue("--nav-clearance"));
  const { clientHeight, clientWidth } = document.documentElement;
  const { top, right, bottom, left, width } = anchor.getBoundingClientRect();
  const viewportBottom = clientHeight - edge;

  if (bottom <= rail || top >= viewportBottom || right <= 0 || left >= clientWidth) {
    delete card.dataset.positioned;
    return;
  }

  const center = left + width / 2;
  const cardWidth = card.offsetWidth;
  const height = card.querySelector<HTMLElement>(".act-tip-panel")!.offsetHeight;
  const x = clamp(center - cardWidth / 2, edge, clientWidth - edge - cardWidth);
  const copyBounds = Array.from(copy.children, (child) => child.getBoundingClientRect()).filter(
    (rect) => rect.right > x && rect.left < x + cardWidth,
  );
  const hitsCopy = (y: number) =>
    copyBounds.some((rect) => y < rect.bottom + edge && y + height > rect.top - edge);

  const above = top - gap - height;
  const below = bottom + gap;
  const fits = (y: number) => y >= rail && y + height <= viewportBottom && !hitsCopy(y);
  const upperFloor = Math.max(
    rail,
    ...copyBounds.filter((rect) => rect.top < top).map((rect) => rect.bottom + edge),
  );
  const lowerCeiling = Math.min(
    viewportBottom,
    ...copyBounds.filter((rect) => rect.bottom > bottom).map((rect) => rect.top - edge),
  );
  const upperRoom = top - gap - upperFloor;
  const lowerRoom = lowerCeiling - below;
  const useAbove = fits(above) || (!fits(below) && upperRoom >= lowerRoom);
  const room = useAbove ? upperRoom : lowerRoom;

  if (!fits(useAbove ? above : below) && room < height) {
    // Em janelas muito baixas, use a faixa livre mais próxima da loja.
    const gaps = copyBounds
      .map(({ top: start, bottom: end }) => [
        Math.max(rail, start - edge),
        Math.min(viewportBottom, end + edge),
      ])
      .filter(([start, end]) => start < end)
      .sort(([a], [b]) => a - b);
    let floor = rail;
    const candidates: number[] = [];
    for (const [start, end] of [...gaps, [viewportBottom, viewportBottom]]) {
      if (start - floor >= height)
        candidates.push(clamp(useAbove ? above : below, floor, start - height));
      floor = Math.max(floor, end);
    }
    candidates.sort(
      (a, b) =>
        Math.abs(a + height / 2 - (top + bottom) / 2) -
        Math.abs(b + height / 2 - (top + bottom) / 2),
    );
    if (candidates[0] === undefined) {
      delete card.dataset.positioned;
      return;
    }
    const y = candidates[0];
    card.style.setProperty("--tip-y", `${y}px`);
    card.dataset.side = y + height / 2 < (top + bottom) / 2 ? "above" : "below";
  } else {
    card.style.setProperty("--tip-y", `${useAbove ? above : below}px`);
    card.dataset.side = useAbove ? "above" : "below";
  }

  card.style.setProperty("--tip-x", `${x}px`);
  card.style.setProperty("--tip-arrow-x", `${clamp(center - x, edge, cardWidth - edge)}px`);
  if (animate && card.dataset.positioned) card.dataset.sliding = "";
  card.dataset.positioned = "";
}

export function ShopTooltip({
  preview,
  anchor,
  copy,
  mobile,
  openLink,
  onDismiss,
  onEnter,
  onLeave,
}: {
  preview?: Preview;
  anchor?: HTMLElement;
  copy: RefObject<HTMLElement | null>;
  mobile: boolean;
  openLink: RefObject<HTMLAnchorElement | null>;
  onDismiss: () => void;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const { t } = useI18n();
  const root = useRef<HTMLElement>(null);
  const previousAnchor = useRef<HTMLElement>(undefined);
  const [last, setLast] = useState(preview);
  if (
    preview &&
    (preview.href !== last?.href ||
      preview.title !== last.title ||
      preview.description !== last.description)
  )
    setLast(preview);

  useLayoutEffect(() => {
    const card = root.current;
    const copyNode = copy.current;
    if (!card || !copyNode || !anchor || mobile) {
      previousAnchor.current = undefined;
      return;
    }
    const sliding = Boolean(previousAnchor.current && previousAnchor.current !== anchor);
    previousAnchor.current = anchor;
    placeTooltip(card, anchor, copyNode, sliding);
    let frame = 0;
    const stopSliding = window.setTimeout(() => {
      delete card.dataset.sliding;
    }, 160);
    const schedule = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          placeTooltip(card, anchor, copyNode, false);
        });
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(copyNode);
    resize.observe(card);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // A âncora também se move com a perspectiva da rua.
    const street = copyNode.closest(".act-street-stage");
    street?.addEventListener("pointermove", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(stopSliding);
      delete card.dataset.sliding;
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      street?.removeEventListener("pointermove", schedule);
    };
  }, [anchor, copy, mobile]);

  const visible = Boolean(preview && (mobile || anchor));
  return (
    <aside
      ref={root}
      id="street-shop-preview"
      className="act-shop-tooltip"
      data-open={visible}
      data-mobile-card={mobile}
      inert={!visible}
      aria-hidden={!visible}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
    >
      <div className="act-tip-motion">
        <div className="act-tip-arrow" aria-hidden="true" />
        {last && (
          <div className="act-tip-panel">
            <div className="act-tip-icon">
              <Icon name={last.icon} size={40} />
            </div>
            <div className="act-tip-copy">
              <div role="status" aria-live="polite" aria-atomic="true">
                <strong className="act-pixel">{last.title}</strong>
                <p id="street-card-description">{last.description}</p>
              </div>
              <a
                ref={openLink}
                href={last.href}
                className="act-tip-open act-pixel"
                tabIndex={mobile ? undefined : -1}
                data-cursor="pointer"
                aria-describedby="street-card-description"
              >
                {t("v9Open")}
                <PixelArrow />
              </a>
            </div>
            {mobile && (
              <button
                type="button"
                aria-label={t("v9Close")}
                onClick={onDismiss}
                data-cursor="pointer"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    d="m3 3 10 10m0-10L3 13"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
