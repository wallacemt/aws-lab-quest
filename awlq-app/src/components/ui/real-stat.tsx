"use client";

import { useEffect, useState } from "react";

export function RealStat({ endpoint, label, suffix = "" }: { endpoint: string; label: string; suffix?: string }) {
  const [target, setTarget] = useState<number | null>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (typeof data?.value === "number" && Number.isFinite(data.value)) setTarget(data.value);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [endpoint]);

  useEffect(() => {
    if (target === null) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 1200, 1);
      setCount(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return (
    <div className="flex flex-col items-center">
      <span className="font-mono text-2xl font-bold tabular-nums" style={{ color: "var(--pixel-primary,#f97316)" }}>
        {target === null ? "—" : `${count.toLocaleString("pt-BR")}${suffix}`}
      </span>
      <span className="font-mono text-[10px] uppercase text-white/60">{label}</span>
    </div>
  );
}
