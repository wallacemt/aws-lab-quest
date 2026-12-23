// Relógios do loading. Todos em ms, medidos com performance.now().
export const MIN_SHOW = 1400;      // tempo mínimo de exibição desde a montagem
export const HOLD_AFTER = 700;     // espera extra depois que a API responde (sucesso ou erro)
export const HARD_CAP = 9000;      // teto absoluto: passou disso, segue com o fallback
export const SLEEPY_AFTER = 2500;  // o Nimbo cochila se a API demorar mais que isso
export const STATUS_EVERY = 1600;  // troca da frase de status
export const CHEER_FOR = 500;      // "Tudo pronto!" antes da onda
export const WAVE_DECODE_CAP = 1500;
export const HERO_DECODE_CAP = 2000;

export const WAVE_LAYERS = ["back", "mid", "front"] as const;
export const waveSrc = (name: string) => `/art/v9/loading/${name}.webp`;
export const heroSrc = () => matchMedia("(max-width: 640px)").matches
  ? "/art/v9/scenes/hero-street-mobile.webp"
  : "/art/v9/scenes/hero-street.webp";
