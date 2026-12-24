import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { artDimensions } from "../art-dimensions";
import { artUrl, useArtMetadata, webpUrl } from "../art";
import { reducedMotion } from "../smooth-scroll";

const decoded = new Map<string, Promise<void>>();

const decodedUrls = new Map<string, string>();

async function loadSprite(url: string) {
  const image = new Image();
  image.decoding = "async";
  const webp = webpUrl(url);
  image.src = webp ?? url;
  try {
    await image.decode();
  } catch (error) {
    if (!webp) throw error;
    image.src = url;
    await image.decode();
  }
  decodedUrls.set(url, image.src);
}

function spriteBackground(name: string) {
  const url = artUrl(name);
  return `url("${decodedUrls.get(url) ?? url}")`;
}

export function decodeArt(url: string) {
  let request = decoded.get(url);
  if (!request) {
    request = loadSprite(url).catch((error) => {
      decoded.delete(url);
      throw error;
    });
    decoded.set(url, request);
  }
  return request;
}

export interface SpriteOverlay {
  name: string;
  width?: number;
  height?: number;
  columns?: number;
  frame?: number;
  position?: (sheet: string, frame: number) => readonly [x: number, y: number, scale?: number];
}

interface SpriteProps {
  name: string;
  width?: number;
  height?: number;
  columns?: number;
  rows?: number;
  row?: number;
  frame?: number;
  duration?: number;
  once?: boolean;
  eager?: boolean;
  fluid?: boolean;
  interruptible?: boolean;
  className?: string;
  overlay?: SpriteOverlay;
  onFrame?: (sheet: string, frame: number) => void;
  onEnd?: () => void;
}

function geometry(props: SpriteProps) {
  const known = artDimensions[props.name];
  const columns = known?.[2] ?? props.columns ?? 1;
  const rows = known?.[3] ?? props.rows ?? 1;
  return {
    columns,
    rows,
    width: known ? known[0] / columns : (props.width ?? 1),
    height: known ? known[1] / rows : (props.height ?? props.width ?? 1),
  };
}

function source(s: SpriteProps) {
  return [s.name, s.rows, s.columns, s.width, s.height, s.overlay?.name].join("|");
}

export function Sprite(input: SpriteProps) {
  const meta = useArtMetadata(input.name);
  const props = meta
    ? {
        ...input,
        width: meta.frame_width,
        height: meta.frame_height,
        columns: meta.columns,
        rows: meta.rows,
        duration: input.frame !== undefined || input.duration === 0 ? 0 : meta.duration_ms,
        once: input.once ?? !meta.loop,
      }
    : input;
  const wrapper = useRef<HTMLSpanElement>(null);
  const cell = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const latest = useRef(props);
  const refresh = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    latest.current = props;
    refresh.current();
  });
  const { width, height } = geometry(props);
  const style = {
    "--sprite-width": `${width}px`,
    aspectRatio: `${width} / ${height}`,
    ...(meta?.anchor && {
      "--anchor-x": `${(meta.anchor.x / width) * 100}%`,
      "--anchor-y": `${(meta.anchor.y / height) * 100}%`,
    }),
  } as CSSProperties;

  useLayoutEffect(() => {
    const host = wrapper.current!;
    const tile = cell.current!;
    const overlayNode = layer.current!;
    let active: SpriteProps | undefined;
    let pending: SpriteProps | undefined;
    let requested = "";
    let inView = false;
    let raf = 0,
      available = host.clientWidth,
      last = 0,
      elapsed = 0;
    let painted = "";
    let stale = false;

    function paint(index: number) {
      if (!active) return;
      const config = source(active) === source(latest.current) ? latest.current : active;
      const grid = geometry(config);
      const frame = Math.max(0, Math.min(grid.columns - 1, index));
      const row = Math.max(0, Math.min(grid.rows - 1, config.row ?? 0));
      // Em espaços menores, reduzimos a célula inteira. A origem segue a grade de pixels CSS.
      const ratio = Math.max(1, available) / grid.width;
      const w = config.fluid
        ? Math.max(1, Math.round(available))
        : ratio >= 1
          ? grid.width * Math.floor(ratio)
          : Math.max(1, Math.round(grid.width / Math.ceil(1 / ratio)));
      const h = Math.max(1, Math.round((w * grid.height) / grid.width));
      const key = [source(config), frame, row, w, h, config.overlay?.frame].join("|");
      if (painted === key) return;
      painted = key;
      Object.assign(tile.style, {
        width: `${w}px`,
        height: `${h}px`,
        backgroundImage: spriteBackground(config.name),
        backgroundSize: `${w * grid.columns}px ${h * grid.rows}px`,
        backgroundPosition: `${frame * -w}px ${row * -h}px`,
      });
      host.dataset.frame = String(frame);
      host.dataset.sheet = config.name;
      const overlay = config.overlay;
      overlayNode.hidden = !overlay;
      if (overlay) {
        const [x, y, size = 1] = overlay.position?.(config.name, frame) ?? [0, 0, 1];
        const scale = w / grid.width;
        const overlayWidth = Math.round((overlay.width ?? grid.width) * scale * size);
        const overlayHeight = Math.round((overlay.height ?? grid.height) * scale * size);
        Object.assign(overlayNode.style, {
          width: `${overlayWidth}px`,
          height: `${overlayHeight}px`,
          left: `${Math.round(x * scale)}px`,
          top: `${Math.round(y * scale)}px`,
          backgroundImage: spriteBackground(overlay.name),
          backgroundSize: `${overlayWidth * (overlay.columns ?? 1)}px ${overlayHeight}px`,
          backgroundPosition: `${-(overlay.frame ?? 0) * overlayWidth}px 0px`,
        });
      }
      config.onFrame?.(config.name, frame);
    }

    function tick(now: number) {
      raf = 0;
      if (!active && !pending) return;
      const previous = elapsed;
      if (last && now) elapsed += now - last;
      last = now;
      const duration = active?.duration ?? 0;
      const still = reducedMotion();
      if (
        pending &&
        (!active || active.interruptible || !duration || !inView || still || elapsed >= duration)
      ) {
        active = pending;
        pending = undefined;
        elapsed = 0;
        painted = "";
      }
      if (!active) return;
      const config = source(active) === source(latest.current) ? latest.current : active;
      const run = Boolean(config.duration && inView && !still);
      const span = config.duration || 1;
      const done = run && config.once && elapsed >= span;
      const columns = geometry(config).columns;
      paint(
        run
          ? done
            ? columns - 1
            : Math.floor(((elapsed % span) / span) * columns)
          : (config.frame ?? 0),
      );
      tile.style.willChange = run && !done ? "background-position" : "";
      if (done && previous < span) config.onEnd?.();
      if (run && !done) raf = requestAnimationFrame(tick);
    }

    function update() {
      const config = latest.current;
      const key = source(config);
      if ((inView || config.eager) && key !== requested) {
        requested = key;
        pending = undefined;
        const body = decodeArt(artUrl(config.name));
        const overlay = config.overlay
          ? decodeArt(artUrl(config.overlay.name)).catch(() => undefined)
          : Promise.resolve();
        void Promise.all([body, overlay])
          .then(() => {
            if (stale || requested !== key) return;
            pending = latest.current;
            if (!raf) tick(0);
          })
          .catch(() => {});
      }
      if (!raf) tick(0);
      else if (active && source(active) === key) paint(Number(host.dataset.frame ?? 0));
    }
    refresh.current = update;
    const resize = new ResizeObserver(([entry]) => {
      available = entry.contentRect.width;
      update();
    });
    resize.observe(host);
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView) {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      }
      update();
    });
    visibility.observe(host);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", update);
    update();
    return () => {
      stale = true;
      cancelAnimationFrame(raf);
      resize.disconnect();
      visibility.disconnect();
      motion.removeEventListener("change", update);
      refresh.current = () => {};
    };
  }, []);

  return (
    <span
      ref={wrapper}
      className={`sprite ${props.className ?? ""}`}
      data-art={input.name}
      aria-hidden="true"
      style={style}
    >
      <span className="sprite-cell" ref={cell}>
        <span className="sprite-overlay" ref={layer} hidden />
      </span>
    </span>
  );
}
