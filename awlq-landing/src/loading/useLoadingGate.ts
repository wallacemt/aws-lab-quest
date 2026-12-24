import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "../smooth-scroll";
import {
  CHEER_FOR,
  HARD_CAP,
  HERO_DECODE_CAP,
  HOLD_AFTER,
  MIN_SHOW,
  WAVE_DECODE_CAP,
  WAVE_LAYERS,
  heroSrc,
  waveSrc,
} from "./timing";

/** Decodifica a imagem, mas nunca espera além de `cap` (falha de rede não trava o loading). */
function decode(src: string, cap: number) {
  const image = new Image();
  image.src = src;
  return Promise.race([
    image.decode().catch(() => undefined),
    new Promise((done) => setTimeout(done, cap)),
  ]);
}

/**
 * Decide quando a onda pode começar: dados assentados (sucesso ou erro) + MIN_SHOW + HOLD_AFTER
 * + imagens da onda e do hero decodificadas. HARD_CAP vence tudo.
 */
export function useLoadingGate(settled: boolean) {
  const [mountedAt] = useState(() => performance.now());
  const [assets, setAssets] = useState(false);
  const [ready, setReady] = useState(false);
  const settledAt = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    const waves = [...WAVE_LAYERS.map((layer) => `cloud-wave-${layer}`), "cloud-puffs"].map(
      (name) => decode(waveSrc(name), WAVE_DECODE_CAP),
    );
    void Promise.all([...waves, decode(heroSrc(), HERO_DECODE_CAP)]).then(() => {
      if (alive) setAssets(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (ready) return;
    const now = performance.now();
    if (settled && settledAt.current === null) settledAt.current = now;
    const scale = reducedMotion() ? 0.5 : 1;
    let wait = mountedAt + HARD_CAP - now;
    if (settled && assets) {
      const due = Math.max(
        mountedAt + MIN_SHOW * scale,
        settledAt.current! + (HOLD_AFTER + CHEER_FOR) * scale,
      );
      wait = Math.min(wait, due - now);
    }
    const timer = setTimeout(() => setReady(true), Math.max(0, wait));
    return () => clearTimeout(timer);
  }, [settled, assets, ready, mountedAt]);

  return { ready, mountedAt };
}
