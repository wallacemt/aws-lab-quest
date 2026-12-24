export interface Certification {
  code: string;
  name: string;
  examLevel: string;
  badgeImageUrl: string | null;
}

export interface LandingFeature {
  key: string;
  group: string;
  title: string;
  description: string;
  href: string;
  icon: string;
  emoji?: string;
}

export interface LandingStats {
  questions: number;
  simulados: number;
  users: number;
  certifications: number;
}

export interface LandingLevel {
  number: number;
  name: string;
  min: number;
  max: number | null;
  tone: string;
  description: string;
  imageUrl: string | null;
}

export interface LandingAchievement {
  code: string;
  name: string;
  description: string;
  rarity: string;
  imageUrl: string | null;
}

export interface LandingLibraryItem {
  id: string;
  type: string;
  title: string;
  description: string;
  category: string;
  authorName: string;
  accessCount: number;
}

export interface LandingFlashcard {
  id: string;
  front: string;
  back: string;
  service: string;
}

export interface LandingRelease {
  version: string;
  releasedAt: string;
  entries: { category: string; text: string }[];
}

export interface LandingReview {
  id: string;
  rating: number;
  text: string;
  name: string;
  locale: string;
  featured: boolean;
  createdAt: string;
  avatarUrl: string | null;
}

export interface LandingReviewsSummary {
  count: number;
  average: number | null;
}

export interface LandingData {
  version: string;
  certifications: Certification[];
  features: LandingFeature[];
  stats?: LandingStats;
  levels: LandingLevel[];
  achievements: LandingAchievement[];
  library: LandingLibraryItem[];
  flashcards: LandingFlashcard[];
  changelog: LandingRelease[];
  // TODO(api): expor todas as avaliações aprovadas. A API limita a 12 e prioriza as destacadas.
  reviews: LandingReview[];
  reviewsSummary?: LandingReviewsSummary;
}

const apiUrl = (import.meta.env?.VITE_API_URL ?? "").replace(/\/$/, "");
const appUrl = (
  import.meta.env?.VITE_APP_URL || (import.meta.env?.DEV ? "http://localhost:3000" : "")
).replace(/\/$/, "");

export function appLink(path: string) {
  return /^\/(?![/\\])[^\\]*$/.test(path) ? appUrl + path : appUrl + "/";
}

let cached: LandingData | undefined;
let pending: Promise<LandingData> | undefined;
export type LandingProgress = number | null;
let progress: LandingProgress = null;
const listeners = new Set<(value: number | null) => void>();

export const getLandingProgress = () => progress;

export function subscribeLandingProgress(listener: (value: number | null) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function reportProgress(value: number | null) {
  progress = value;
  listeners.forEach((listener) => listener(value));
}

async function readLandingResponse(response: Response): Promise<unknown> {
  const size = Number(response.headers.get("content-length"));
  const encoding = response.headers.get("content-encoding");
  if (
    !response.body ||
    !Number.isFinite(size) ||
    size <= 0 ||
    (encoding ? encoding !== "identity" : response.type === "cors")
  ) {
    return response.json();
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let json = "";
  reportProgress(0);
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      received += chunk.value.byteLength;
      json += decoder.decode(chunk.value, { stream: true });
      reportProgress(Math.min(received / size, 1));
    }
    return JSON.parse(json + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

export function getCachedLandingData() {
  return cached;
}

export function loadLandingData() {
  if (cached) return Promise.resolve(cached);
  if (pending) return pending;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  reportProgress(null);
  pending = fetch(apiUrl + "/api/public/landing", { signal: controller.signal })
    .then(async (response) => {
      if (!response.ok) throw new Error(`Landing API returned ${response.status}`);
      cached = normalizeLandingData(await readLandingResponse(response));
      reportProgress(1);
      return cached;
    })
    .finally(() => {
      clearTimeout(timer);
      pending = undefined;
    });

  return pending;
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

const string = (value: unknown, fallback = "") =>
  typeof value === "string" ? value.trim() : fallback;
const natural = (value: unknown) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
const list = (value: unknown) => (Array.isArray(value) ? value.map(object) : []);
const path = (value: unknown) => /^\/(?![/\\])[^\\]*$/.test(string(value));
const date = (value: unknown) => !Number.isNaN(Date.parse(string(value)));

export function normalizeLandingData(payload: unknown): LandingData {
  const upstreamError = object(payload).upstreamError;
  if (typeof upstreamError === "string") throw new Error(upstreamError);
  const data = object(payload);
  if (!Array.isArray(data.certifications) && !Array.isArray(data.features))
    throw new Error("Formato inválido / invalid response format");
  const { questions, simulados, users, certifications } = object(data.stats);
  const counts = [questions, simulados, users, certifications].map(natural);
  const { count, average } = object(data.reviewsSummary);
  const reviewCount = natural(count);
  return {
    version: string(data.version),
    stats: counts.every((value) => value !== undefined)
      ? {
          questions: counts[0]!,
          simulados: counts[1]!,
          users: counts[2]!,
          certifications: counts[3]!,
        }
      : undefined,
    certifications: list(data.certifications).flatMap((item) => {
      const code = string(item.code).replace(/-Ç/g, "-C");
      return code
        ? [
            {
              code,
              name: string(item.name) || code,
              examLevel: string(item.examLevel),
              badgeImageUrl: /^(https?:\/\/[^/]|\/(?![/\\]))/i.test(string(item.badgeImageUrl))
                ? string(item.badgeImageUrl)
                : null,
            },
          ]
        : [];
    }),
    features: list(data.features).flatMap((item) => {
      const key = string(item.key),
        title = string(item.title);
      return key && title && path(item.href)
        ? [
            {
              key,
              title,
              href: string(item.href),
              description: string(item.description),
              group: string(item.group) || "comunidade",
              icon: string(item.icon),
              emoji: string(item.emoji),
            },
          ]
        : [];
    }),
    levels: list(data.levels)
      .flatMap((item) => {
        const number = natural(item.number),
          min = natural(item.min);
        return number && min !== undefined
          ? [
              {
                number,
                min,
                max: natural(item.max) ?? null,
                name: string(item.name),
                tone: string(item.tone),
                description: string(item.description),
                imageUrl: /^(https?:\/\/[^/]|\/(?![/\\]))/i.test(string(item.imageUrl))
                  ? string(item.imageUrl)
                  : null,
              },
            ]
          : [];
      })
      .sort((a, b) => a.number - b.number),
    achievements: list(data.achievements).flatMap((item) => {
      const code = string(item.code),
        name = string(item.name);
      const imageUrl = string(item.imageUrl);
      return code && name
        ? [
            {
              code,
              name,
              description: string(item.description),
              rarity: string(item.rarity) || "common",
              imageUrl: /^(https?:\/\/[^/]|\/(?![/\\]))/i.test(imageUrl) ? imageUrl : null,
            },
          ]
        : [];
    }),
    library: list(data.library).flatMap((item) => {
      const id = string(item.id),
        title = string(item.title);
      const accessCount = natural(item.accessCount);
      return id && title
        ? [
            {
              id,
              title,
              type: string(item.type),
              description: string(item.description),
              category: string(item.category),
              authorName: string(item.authorName),
              accessCount: accessCount ?? 0,
            },
          ]
        : [];
    }),
    flashcards: list(data.flashcards).flatMap((item) => {
      const id = string(item.id),
        front = string(item.front),
        back = string(item.back);
      return id && front && back ? [{ id, front, back, service: string(item.service) }] : [];
    }),
    changelog: list(data.changelog).flatMap((item) => {
      const version = string(item.version);
      return version
        ? [
            {
              version,
              releasedAt: date(item.releasedAt) ? string(item.releasedAt) : "",
              entries: list(item.entries).flatMap(({ text, category }) =>
                string(text) ? [{ text: string(text), category: string(category) }] : [],
              ),
            },
          ]
        : [];
    }),
    reviews: normalizeReviews(data.reviews),
    reviewsSummary:
      reviewCount === undefined
        ? undefined
        : {
            count: reviewCount,
            average: typeof average === "number" && average >= 1 && average <= 5 ? average : null,
          },
  };
}

function normalizeReviews(value: unknown): LandingReview[] {
  return list(value).flatMap((item) => {
    const rating = natural(item.rating);
    const id = string(item.id),
      name = string(item.name),
      text = string(item.text);
    const locale = string(item.locale);
    const avatarUrl = string(item.avatarUrl);
    return rating && rating <= 5 && id && name && text
      ? [
          {
            id,
            name,
            text,
            rating,
            featured: item.featured === true,
            avatarUrl: /^(https?:\/\/[^/]|\/(?![/\\]))/i.test(avatarUrl) ? avatarUrl : null,
            createdAt: date(item.createdAt) ? string(item.createdAt) : "",
            locale: /^[a-z]{2,3}(?:-[a-z\d]{2,8})*$/i.test(locale) ? locale : "pt-BR",
          },
        ]
      : [];
  });
}

export interface ReviewsPage {
  reviews: LandingReview[];
  page: number;
  pages: number;
  total: number;
  distribution: { rating: number; count: number }[];
}

/** Página do mural completo (`/api/public/reviews`), com filtro opcional por nota. */
export async function loadReviewsPage(
  page: number,
  rating: number | null,
  signal?: AbortSignal,
): Promise<ReviewsPage> {
  const query = new URLSearchParams({ page: String(page) });
  if (rating) query.set("rating", String(rating));
  const response = await fetch(`${apiUrl}/api/public/reviews?${query}`, { signal });
  if (!response.ok) throw new Error(`Reviews API returned ${response.status}`);
  const data = object(await response.json());
  return {
    reviews: normalizeReviews(data.reviews),
    page: natural(data.page) || page,
    pages: natural(data.pages) || 1,
    total: natural(data.total) ?? 0,
    distribution: list(data.distribution).flatMap((item) => {
      const stars = natural(item.rating),
        count = natural(item.count);
      return stars && stars <= 5 && count !== undefined ? [{ rating: stars, count }] : [];
    }),
  };
}
