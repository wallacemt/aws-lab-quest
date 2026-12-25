export type ThemePreset = {
  id: string;
  label: string;
  emoji: string;
  vars: Record<string, string>;
};

export const ALL_PIXEL_VARS = [
  "--pixel-primary",
  "--pixel-accent",
  "--pixel-bg",
  "--pixel-card",
  "--pixel-border",
  "--pixel-shadow",
  "--pixel-text",
  "--pixel-subtext",
  "--pixel-muted",
] as const;

/** Mirrors the :root default values in globals.css — used to seed the custom-theme color editor. */
export const DEFAULT_PIXEL_VARS: Record<string, string> = {
  "--pixel-bg": "#f3e6fb",
  "--pixel-card": "#fffaf0",
  "--pixel-border": "#8a68c0",
  "--pixel-shadow": "#d5bfee",
  "--pixel-text": "#1d1233",
  "--pixel-subtext": "#56447c",
  "--pixel-primary": "#b84c00",
  "--pixel-accent": "#1c6b45",
  "--pixel-muted": "#ecdff8",
};

export const PIXEL_VAR_LABELS: Record<string, string> = {
  "--pixel-primary": "Primária",
  "--pixel-accent": "Destaque",
  "--pixel-bg": "Fundo",
  "--pixel-card": "Cartão",
  "--pixel-border": "Borda",
  "--pixel-shadow": "Sombra",
  "--pixel-text": "Texto",
  "--pixel-subtext": "Subtexto",
  "--pixel-muted": "Neutro",
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "default",
    label: "Padrão",
    emoji: "🎮",
    vars: {},
  },
  {
    id: "synthwave",
    label: "Synthwave",
    emoji: "🌆",
    vars: {
      "--pixel-bg": "#1a0a2e",
      "--pixel-card": "#2d1b4e",
      "--pixel-border": "#ff00ff",
      "--pixel-shadow": "#ff00ff",
      "--pixel-primary": "#ff00ff",
      "--pixel-accent": "#00ffff",
      "--pixel-text": "#f0e6ff",
      "--pixel-subtext": "#b89fd8",
      "--pixel-muted": "#3d2260",
    },
  },
  {
    id: "forest",
    label: "Floresta",
    emoji: "🌲",
    vars: {
      "--pixel-bg": "#0a1a0a",
      "--pixel-card": "#0d2d0d",
      "--pixel-border": "#22c55e",
      "--pixel-shadow": "#15803d",
      "--pixel-primary": "#22c55e",
      "--pixel-accent": "#84cc16",
      "--pixel-text": "#dcfce7",
      "--pixel-subtext": "#86efac",
      "--pixel-muted": "#14532d",
    },
  },
  {
    id: "ocean",
    label: "Oceano",
    emoji: "🌊",
    vars: {
      "--pixel-bg": "#0a0e1a",
      "--pixel-card": "#0d1a2d",
      "--pixel-border": "#38bdf8",
      "--pixel-shadow": "#0284c7",
      "--pixel-primary": "#38bdf8",
      "--pixel-accent": "#818cf8",
      "--pixel-text": "#e0f2fe",
      "--pixel-subtext": "#7dd3fc",
      "--pixel-muted": "#0c2340",
    },
  },
  {
    id: "amber",
    label: "Âmbar",
    emoji: "🔥",
    vars: {
      "--pixel-bg": "#1a0e00",
      "--pixel-card": "#2d1a00",
      "--pixel-border": "#f59e0b",
      "--pixel-shadow": "#b45309",
      "--pixel-primary": "#f59e0b",
      "--pixel-accent": "#ef4444",
      "--pixel-text": "#fef3c7",
      "--pixel-subtext": "#fcd34d",
      "--pixel-muted": "#3d1f00",
    },
  },
  {
    id: "midnight",
    label: "Midnight",
    emoji: "🌙",
    vars: {
      "--pixel-bg": "#0d0d0d",
      "--pixel-card": "#1a1a1a",
      "--pixel-border": "#a855f7",
      "--pixel-shadow": "#7c3aed",
      "--pixel-primary": "#a855f7",
      "--pixel-accent": "#ec4899",
      "--pixel-text": "#f5f0ff",
      "--pixel-subtext": "#c4b5fd",
      "--pixel-muted": "#2d1f40",
    },
  },
  {
    id: "retro",
    label: "Retro",
    emoji: "👾",
    vars: {
      "--pixel-bg": "#1c1c1c",
      "--pixel-card": "#2a2a2a",
      "--pixel-border": "#facc15",
      "--pixel-shadow": "#ca8a04",
      "--pixel-primary": "#facc15",
      "--pixel-accent": "#f97316",
      "--pixel-text": "#fefce8",
      "--pixel-subtext": "#fde68a",
      "--pixel-muted": "#3a3000",
    },
  },
];

export function findThemePreset(id: string): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS[0]!;
}

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{3,8}$/;

/** Validates a user-submitted color map: keys must be known --pixel-* vars, values must be hex colors. */
export function isValidColorMap(value: unknown): value is Record<string, string> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return false;
  return entries.every(
    ([key, val]) =>
      (ALL_PIXEL_VARS as readonly string[]).includes(key) &&
      typeof val === "string" &&
      HEX_COLOR_REGEX.test(val),
  );
}

const INK = "#1d1233";

/** Hex de 3, 4, 6 ou 8 dígitos em [r, g, b, a], de 0 a 1. */
function parseHex(color: string): number[] | null {
  const digits = color.slice(1);
  const hex = digits.length < 6 ? digits.replace(/./g, "$&$&") : digits;
  if (!/^([\da-f]{6}|[\da-f]{8})$/i.test(hex)) return null;
  return [0, 2, 4, 6].map((start) => parseInt(hex.slice(start, start + 2) || "ff", 16) / 255);
}

/** Tinta ou branco, o que contrastar mais com a cor de fundo. Cor translúcida é composta sobre `surface`. */
export function readableTextOn(background: string, surface = "#ffffff"): string {
  const color = parseHex(background);
  if (!color) return INK;
  const alpha = color[3];
  const under = parseHex(surface) ?? [1, 1, 1];
  const channels = [0, 1, 2].map((index) => {
    const value = color[index] * alpha + under[index] * (1 - alpha);
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  // 0.01 é a luminância da tinta.
  return 1.05 / (luminance + 0.05) > (luminance + 0.05) / 0.06 ? "#ffffff" : INK;
}
