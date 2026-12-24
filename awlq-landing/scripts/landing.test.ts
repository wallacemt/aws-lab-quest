import { detectLocale } from "../src/i18n/locale";
import { describe, expect, test } from "bun:test";
import { normalizeLandingData } from "../src/services/landing-api";
import { artSources, parseArtManifest } from "../src/art";
import pt from "../src/i18n/pt-BR";
import en from "../src/i18n/en";
import es from "../src/i18n/es";
import { fallback } from "../src/data/fallback";
import { localizeFeature, localizeAchievement } from "../src/i18n/catalog";
import { fixture } from "./landing-fixture";

describe("contrato público da landing", () => {
  test("preserva o payload completo e a URL absoluta do selo", () => {
    const sample = fixture();
    expect(normalizeLandingData(sample)).toEqual(sample);
    expect(sample.features).toHaveLength(18);
  });

  test("normaliza campos ausentes e descarta avaliações inválidas", () => {
    const data = normalizeLandingData({
      certifications: [{ code: "CLF-C02" }],
      reviews: [
        null,
        { id: "invalid", name: "demo", rating: 6, text: "demo" },
        { id: "ok", name: "demo", rating: 4, text: "demo", locale: "??" },
      ],
    });
    expect(data.certifications).toEqual([
      { code: "CLF-C02", name: "CLF-C02", examLevel: "", badgeImageUrl: null },
    ]);
    expect(data.features).toEqual([]);
    expect(data.levels).toEqual([]);
    expect(data.changelog).toEqual([]);
    expect(data.achievements).toEqual([]);
    expect(data.library).toEqual([]);
    expect(data.stats).toBeUndefined();
    expect(data.reviews).toEqual([
      {
        id: "ok",
        name: "demo",
        rating: 4,
        text: "demo",
        locale: "pt-BR",
        featured: false,
        createdAt: "",
        avatarUrl: null,
      },
    ]);
    expect(data.reviewsSummary).toBeUndefined();
    expect(normalizeLandingData({ features: [] }).reviews).toEqual([]);
  });

  test("mantém média nula e rejeita uma resposta que não é da landing", () => {
    expect(
      normalizeLandingData({ features: [], reviewsSummary: { count: 0, average: null } })
        .reviewsSummary,
    ).toEqual({ count: 0, average: null });
    expect(() => normalizeLandingData("<html>")).toThrow();
  });
});

test("locais têm as mesmas chaves e os mesmos parâmetros", () => {
  for (const messages of [en, es]) {
    expect(Object.keys(messages).sort()).toEqual(Object.keys(pt).sort());
    for (const key of Object.keys(pt) as (keyof typeof pt)[]) {
      expect(messages[key].match(/\{\w+\}/g)?.sort()).toEqual(pt[key].match(/\{\w+\}/g)?.sort());
    }
  }
  for (const lang of ["en", "es"] as const) {
    for (const item of fallback.features)
      expect(localizeFeature(item, lang).description).not.toBe(item.description);
    const [achievement] = fixture().achievements;
    expect(localizeAchievement(achievement, lang).name).not.toBe(achievement.name);
    expect(localizeAchievement({ ...achievement, code: "custom" }, lang).name).toBe(
      achievement.name,
    );
  }
});

test("preserva a geometria do manifesto e seleciona WebP e PNG por densidade", () => {
  const sky = "/art/v5/hero/hero-sky";
  const sources = artSources(sky + ".png", sky + "@2x.png");
  expect(sources.webpSrcSet).toBe(`${sky}.webp 1x, ${sky}@2x.webp 2x`);
  expect(sources.srcSet).toBe(`${sky}.png 1x, ${sky}@2x.png 2x`);
  expect(sources.imageSet).toBe(
    `image-set(url("${sky}.webp") type("image/webp") 1x, url("${sky}@2x.webp") type("image/webp") 2x, url("${sky}.png") 1x, url("${sky}@2x.png") 2x)`,
  );
  expect(artSources(sky + ".png").webpSrcSet).toBe(`${sky}.webp 1x`);
  expect(artSources("https://example.org/avatar.png").webpSrcSet).toBeUndefined();
  expect([...parseArtManifest(null)]).toEqual([]);
  const nav = {
    arquivo: "header/nav-icons.png",
    largura: 288,
    altura: 96,
    frame_width: 48,
    frame_height: 48,
    columns: 6,
    rows: 2,
    duration_ms: 0,
    loop: false,
  };
  const assets = [
    nav,
    { ...nav, arquivo: "oculto.png", exists: false },
    { ...nav, arquivo: "fracionado.png", frame_width: 47.5 },
    { ...nav, arquivo: "inset-invalido.png", nine_slice: 48 },
  ];
  expect([...parseArtManifest({ assets }).values()]).toEqual([nav]);
});

describe("detecção de idioma", () => {
  test("prioriza preferência salva e normaliza variantes do navegador", () => {
    expect(detectLocale("es", ["en"], "Europe/Lisbon")).toBe("es");
    expect(detectLocale(null, ["pt-PT"])).toBe("pt-BR");
    expect(detectLocale(null, ["es-MX"])).toBe("es");
    expect(detectLocale(null, ["fr-FR", "es-MX"])).toBe("es");
  });

  test("usa o fuso quando necessário e mantém inglês como fallback", () => {
    expect(detectLocale(null, ["fr-FR"])).toBe("en");
    expect(detectLocale(null, [])).toBe("en");
    expect(detectLocale(null, [], "Europe/Lisbon")).toBe("pt-BR");
    expect(detectLocale(null, ["fr-FR"], "Europe/Madrid")).toBe("es");
    expect(detectLocale(null, [], "America/Buenos_Aires")).toBe("es");
    expect(detectLocale(null, ["en-US"], "America/Sao_Paulo")).toBe("en");
  });
});
