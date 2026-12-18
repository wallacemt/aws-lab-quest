import { useEffect, useRef } from "react";
import { reducedMotion } from "../smooth-scroll";

const COLORS = ["#f4eefc", "#ff9900", "#6bcce6"];
const PX_PER_STAR = 9000;
const REPEL_RADIUS = 120;

type Star = { x: number; y: number; z: number; size: number; color: string };

/** Pixel starfield on a 2D canvas. Parallax follows the pointer, stars are pushed away from it. */
export function StarField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const still = reducedMotion();
    const pointer = { x: -9999, y: -9999 };
    const offset = { x: 0, y: 0, tx: 0, ty: 0 };
    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let raf = 0;
    let visible = true;
    let io: IntersectionObserver | undefined;

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(260, Math.round((w * h) / PX_PER_STAR));
      stars = Array.from({ length: count }, () => {
        const z = 0.2 + Math.random() * 0.8;
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          size: z > 0.8 ? 4 : z > 0.5 ? 3 : 2,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        };
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        let x = s.x + offset.x * s.z * 40;
        let y = s.y + offset.y * s.z * 40;
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < REPEL_RADIUS) {
          const push = ((REPEL_RADIUS - d) / REPEL_RADIUS) * 36 * s.z;
          x += (dx / d) * push;
          y += (dy / d) * push;
        }
        ctx.globalAlpha = 0.35 + s.z * 0.65;
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(x), Math.round(y), s.size, s.size);
      }
      ctx.globalAlpha = 1;
    };

    const tick = () => {
      offset.x += (offset.tx - offset.x) * 0.08;
      offset.y += (offset.ty - offset.y) * 0.08;
      for (const s of stars) {
        s.y += s.z * 0.2;
        if (s.y > h) s.y = 0;
      }
      draw();
      // Pausa quando o hero sai da tela: o loop só se reagenda enquanto visível.
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const onResize = () => {
      build();
      if (still) draw();
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      offset.tx = Math.max(-1, Math.min(1, (pointer.x / w - 0.5) * 2));
      offset.ty = Math.max(-1, Math.min(1, (pointer.y / h - 0.5) * 2));
    };

    build();
    window.addEventListener("resize", onResize);

    if (still) {
      draw();
    } else {
      io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(tick);
      });
      io.observe(canvas);
      window.addEventListener("pointermove", onMove, { passive: true });
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className="starfield" aria-hidden="true" />;
}
