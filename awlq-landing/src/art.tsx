import {
  createContext,
  useContext,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

type Entry = readonly [path: string, fallback?: string];
type Dimensions = {
  largura: number;
  altura: number;
  columns: number;
  rows: number;
  frame_width: number;
  frame_height: number;
  duration_ms: number;
};
type Asset = Dimensions & {
  arquivo: string;
  loop: boolean;
  nine_slice?: number;
  arquivo_2x?: string;
  anchor?: { x: number; y: number };
  screen_rect?: { x: number; y: number; width: number; height: number };
};
type Manifest = ReadonlyMap<string, Asset>;
const registry = {
  hud: ["header/hud-plate"],
  nav: ["header/nav-icons"],
  navGlow: ["header/nav-icon-glow"],
  xpComplete: ["header/xp-bar-complete"],
  trophy: ["header/xp-trophy"],
  world1: ["world/world-1"],
  world2: ["world/world-2"],
  world3: ["world/world-3"],
  world4: ["world/world-4"],
  world5: ["world/world-5"],
  world6: ["world/world-6"],
  console: ["console/console-xl", "features/console"],
  consoleLed: ["console/console-led"],
  slot: ["console/slot-tile"],
  slotGroup: ["console/slot-group-label"],
  insert: ["console/cartridge-insert"],
  scanlines: ["console/screen-scanlines"],
  arena: ["arena/arena-stage-bg", "story/chapter-bg-6"],
  platform: ["arena/arena-platform", "story/trail-tile"],
  bossIdle: ["arena/boss-xl-idle", "arena/boss-idle"],
  bossHit: ["arena/boss-xl-hit", "arena/boss-hit"],
  bossAttack: ["arena/boss-xl-attack", "arena/boss-attack"],
  bossDefeat: ["arena/boss-xl-defeat", "arena/boss-defeat"],
  phase2: ["arena/boss-phase2"],
  bolt: ["arena/nimbo-bolt", "fx/lightning-bolt"],
  minion: ["arena/minion-cloud"],
  minionHit: ["arena/minion-hit"],
  minionDefeat: ["arena/minion-defeat"],
  damage: ["arena/damage-digits"],
  crit: ["arena/crit-star"],
  combo: ["arena/combo-frame"],
  nameplate: ["arena/boss-nameplate"],
  hpFrame: ["arena/hpbar-v3-frame"],
  hpFill: ["arena/hpbar-v3-fill"],
  loot: ["arena/loot-drop", "fx/confetti"],
  review: ["reviews/review-card"],
  featuredReview: ["reviews/review-card-pinned"],
  stars: ["reviews/stars"],
  quotes: ["reviews/quote-marks"],
  quill: ["reviews/quill"],
  railA: ["reviews/rail-a"],
  railB: ["reviews/rail-b"],
  emptyChest: ["reviews/empty-chest", "portals/chest-open"],
  nimboReviews: ["reviews/nimbo-reading-reviews"],
  avatarFrame: ["reviews/avatar-frame"],
  avatar1: ["reviews/avatar-fallback-1"],
  avatar2: ["reviews/avatar-fallback-2"],
  avatar3: ["reviews/avatar-fallback-3"],
  avatar4: ["reviews/avatar-fallback-4"],
  verified: ["reviews/verified-badge"],
  starsPop: ["reviews/stars-pop"],
  flags: ["i18n/flags"],
  languageFrame: ["i18n/lang-switch-frame"],
  languageToggle: ["i18n/lang-toggle"],
  nimboShadow: ["nimbo/nimbo-shadow"],
  focus: ["ui/focus-ring"],
  scrollHint: ["ui/scroll-hint"],
} satisfies Record<string, Entry>;

const registryV4 = {
  console: "console/console-xl-screen-frame",
  bezel: "console/screen-bezel-glow",
  arenaWide: "arena/arena-stage-16x9",
  arenaTall: "arena/arena-stage-portrait",
  arenaForeground: "arena/arena-foreground",
  flash1: "arena/arena-flash-1",
  flash2: "arena/arena-flash-2",
  flash3: "arena/arena-flash-3",
  flash4: "arena/arena-flash-4",
  ctaWide: "cta/cta-scene-16x9",
  ctaTall: "cta/cta-scene-portrait",
  crowned: "cta/cta-nimbo-crowned",
  confetti: "cta/cta-confetti-loop",
  buttonFrame: "cta/cta-button-frame",
  buttonStates: "cta/cta-button-states",
  footerWide: "footer/footer-night-16x9",
  footerTall: "footer/footer-night-portrait",
  footerPortals: "footer/footer-portal-set",
  footerStars: "footer/footer-stars-twinkle",
  sleeping: "footer/nimbo-sleeping",
  props: "story/props-set",
  flashcard: "story/flashcard",
  trail: "story/trail-loop",
} as const;

const registryV5 = {
  world1: "world/world-1",
  world2: "world/world-2",
  world3: "world/world-3",
  world4: "world/world-4",
  world5: "world/world-5",
  world6: "world/world-6",
  arenaWide: "arena/arena-stage-16x9",
  ctaWide: "cta/cta-scene-16x9",
  footerWide: "footer/footer-night-16x9",
  heroSky: "hero/hero-sky",
  cloudBank: "transitions/cloud-bank-wide",
  cloudBankFlip: "transitions/cloud-bank-wide-flip",
  mistFade: "transitions/mist-fade",
  cloudSmall: "transitions/cloud-small-set",
  sunsetBand: "transitions/sunset-band",
  nightBand: "transitions/night-band",
  ctaButton: "cta/cta-button-large",
  ctaTitlePlate: "cta/cta-title-plate",
  reviewCard: "reviews/review-card-large",
  reviewCardEmpty: "reviews/review-card-empty",
  footerCopyPlate: "footer/footer-copy-plate",
  releaseCard: "footer/release-card",
  dreamBubble: "footer/dream-bubble",
} as const;

export type ArtKey = keyof typeof registry | keyof typeof registryV4 | keyof typeof registryV5;
export const artUrl = (name: string) => (name.startsWith("/") ? name : `/art/v2/${name}.png`);
const emptyManifest: Manifest = new Map();
type Manifests = readonly [Manifest, Manifest, Manifest, Manifest];
const ArtManifest = createContext<Manifests | null>(null);
let manifestRequest: Promise<Manifests> | undefined;

export function parseArtManifest(payload: unknown): Manifest {
  if (
    !payload ||
    typeof payload !== "object" ||
    !("assets" in payload) ||
    !Array.isArray(payload.assets)
  )
    return emptyManifest;
  const files = new Map<string, Asset>();
  for (const item of payload.assets) {
    if (
      !item ||
      typeof item !== "object" ||
      item.exists === false ||
      typeof item.arquivo !== "string"
    )
      continue;
    const {
      largura,
      altura,
      columns,
      rows,
      frame_width,
      frame_height,
      duration_ms,
      loop,
      nine_slice,
      anchor,
      screen_rect: screen,
    } = item;
    if (
      ![largura, altura, columns, rows, frame_width, frame_height].every(
        (value) => Number.isInteger(value) && value > 0,
      ) ||
      frame_width * columns !== largura ||
      frame_height * rows !== altura ||
      !Number.isInteger(duration_ms) ||
      duration_ms < 0 ||
      typeof loop !== "boolean"
    )
      continue;
    if (
      nine_slice !== undefined &&
      (!Number.isInteger(nine_slice) ||
        nine_slice < 1 ||
        2 * nine_slice >= Math.min(largura, altura))
    )
      continue;
    if (
      anchor !== undefined &&
      (!anchor ||
        !Number.isInteger(anchor.x) ||
        !Number.isInteger(anchor.y) ||
        anchor.x < 0 ||
        anchor.x >= frame_width ||
        anchor.y < 0 ||
        anchor.y >= frame_height)
    )
      continue;
    if (
      screen !== undefined &&
      (!screen ||
        ![screen.x, screen.y, screen.width, screen.height].every(Number.isInteger) ||
        screen.x < 0 ||
        screen.y < 0 ||
        screen.width < 1 ||
        screen.height < 1 ||
        screen.x + screen.width > largura ||
        screen.y + screen.height > altura)
    )
      continue;
    files.set(item.arquivo, item);
  }
  return files;
}

function loadManifest() {
  function load(version: 3 | 4 | 5 | 6) {
    return fetch(`/art/v${version}/manifest.json`, { signal: AbortSignal.timeout(2500) })
      .then((response) =>
        response.ok && response.headers.get("content-type")?.includes("json")
          ? response.json()
          : null,
      )
      .then(parseArtManifest)
      .catch(() => emptyManifest);
  }
  return (manifestRequest ??= Promise.all([load(3), load(4), load(5), load(6)]));
}

export function ArtProvider({ children }: { children: ReactNode }) {
  const [manifest, setManifest] = useState<Manifests | null>(null);
  useEffect(() => {
    let active = true;
    void loadManifest().then((files) => {
      if (active) setManifest(files);
    });
    return () => {
      active = false;
    };
  }, []);
  return <ArtManifest.Provider value={manifest}>{children}</ArtManifest.Provider>;
}

export function useArtReady() {
  return useContext(ArtManifest) !== null;
}

export function useArtMetadata(name: string) {
  const manifest = useContext(ArtManifest);
  if (name.startsWith("/art/v6/")) return manifest?.[3].get(name.slice(8));
  if (name.startsWith("/art/v4/")) return manifest?.[1].get(name.slice(8));
  if (name.startsWith("/art/v5/")) return manifest?.[2].get(name.slice(8));
  if (name.startsWith("/art/v3/")) return manifest?.[0].get(name.slice(8));
}

const supportsImageSet =
  typeof CSS === "undefined" ||
  CSS.supports("background-image", 'image-set(url("a") type("image/webp") 1x)');

export function webpUrl(url: string) {
  return url.startsWith("/art/") && url.endsWith(".png") ? url.slice(0, -4) + ".webp" : undefined;
}

export function artSources(url?: string, dense?: string) {
  const paths = dense && url ? [url, dense] : url ? [url] : [];
  const webp = paths.map(webpUrl).filter((path) => path !== undefined);
  const candidates = (files: string[]) => files.map((file, i) => `${file} ${i + 1}x`).join(", ");
  const css = (files: string[], type = "") =>
    files.map((file, i) => `url("${file}")${type} ${i + 1}x`);
  const options = [...css(webp, ' type("image/webp")'), ...css(paths)];
  return {
    srcSet: dense ? candidates(paths) : undefined,
    webpSrcSet: candidates(webp) || undefined,
    imageSet: !url
      ? undefined
      : supportsImageSet && webp.length
        ? `image-set(${options.join(", ")})`
        : `url("${url}")`,
  };
}

export function useArt() {
  const manifest = useContext(ArtManifest);
  return (key: ArtKey, fallback?: string) => {
    const pathV4 = registryV4[key as keyof typeof registryV4];
    const pathV5 = registryV5[key as keyof typeof registryV5];
    const [path, v2] = (registry[key as keyof typeof registry] ?? []) as Entry | readonly [];
    const v5 = pathV5 && manifest?.[2].get(`${pathV5}.png`);
    const v4 = pathV4 && manifest?.[1].get(`${pathV4}.png`);
    const meta = v5 || v4 || (path ? manifest?.[0].get(`${path}.png`) : undefined);
    const version = v5 ? 5 : v4 ? 4 : 3;
    const name = meta ? `/art/v${version}/${meta.arquivo}` : (fallback ?? v2);
    const url = name && artUrl(name);
    const dense = v5?.arquivo_2x ? `/art/v5/${v5.arquivo_2x}` : undefined;
    return { name, available: Boolean(meta), meta, url, ...artSources(url, dense) };
  };
}

export function borderArt(art: ReturnType<ReturnType<typeof useArt>>): CSSProperties | undefined {
  return art.url && art.meta?.nine_slice
    ? { borderImage: `${art.imageSet} ${art.meta.nine_slice} fill stretch` }
    : undefined;
}
