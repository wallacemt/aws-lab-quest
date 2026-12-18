import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fixture } from "./landing-fixture";

const modulePath = process.env.PLAYWRIGHT_MODULE;
if (!modulePath) throw new Error("Defina PLAYWRIGHT_MODULE com o caminho do playwright-core.");
// @ts-expect-error O Playwright é fornecido pelo ambiente de verificação.
const { firefox } = (await import(modulePath)) as typeof import("playwright-core");
const output = process.env.D3_CAPTURES ?? "/tmp/awlq-d3-firefox";
const origin = "http://127.0.0.1:4178";
const browser = await firefox.launch({
  executablePath: process.env.FIREFOX_BINARY,
  timeout: 60_000,
});
await mkdir(output, { recursive: true });

type Page = Awaited<ReturnType<typeof browser.newPage>>;

async function open(width: number, height: number, mode: "mock" | "empty" | "v2") {
  if (process.env.D3_TRACE) console.log("Abrindo", width, mode);
  const page = await browser.newPage({ locale: "pt-BR", viewport: { width, height } });
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => {
    errors.push(error.message);
    if (process.env.D3_TRACE) console.error(error);
  });
  const badge = "/art/stats/certificacoes.png";
  await page.route(`${origin}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    requests.push(pathname);
    if (process.env.D3_TRACE) console.log(pathname);
    if (pathname === "/api/public/landing") {
      const data = fixture(0);
      data.certifications.forEach((cert) => {
        cert.badgeImageUrl = origin + badge;
      });
      if (mode === "empty") {
        data.reviews = [];
        data.reviewsSummary = { count: 0, average: null };
      }
      return route.fulfill({ json: data });
    }
    if (mode === "v2" && pathname === "/art/v3/manifest.json")
      return route.fulfill({ status: 404, body: "" });
    const dist = process.env.D3_DIST ?? "dist";
    const path = dist + (pathname === "/" ? "/index.html" : pathname);
    const body = await readFile(path).catch(() => undefined);
    if (!body) return route.fulfill({ status: 404, body: "" });
    const contentTypes: Record<string, string> = {
      html: "text/html",
      js: "text/javascript",
      css: "text/css",
      json: "application/json",
      png: "image/png",
      woff2: "font/woff2",
      svg: "image/svg+xml",
      ico: "image/x-icon",
    };
    return route.fulfill({
      body,
      contentType: contentTypes[path.split(".").at(-1)!] ?? "application/octet-stream",
    });
  });
  await page.goto(origin, { waitUntil: "commit", timeout: 45_000 });
  page.setDefaultTimeout(30_000);
  return { page, requests, errors };
}

async function ready(page: Page) {
  await page.locator(".landing.is-entered").waitFor({ timeout: 45_000 });
  await page.locator("#partida").waitFor({ state: "attached" });
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

async function go(page: Page, selector: string, offset: number) {
  await page.locator(selector).first().waitFor({ state: "attached" });
  await page.evaluate(
    ([selector, offset]) => {
      const box = document.querySelector(selector)!.getBoundingClientRect();
      scrollTo(0, Math.max(0, scrollY + box.top - offset));
    },
    [selector, offset] as const,
  );
  await page.waitForTimeout(450);
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${output}/${name}.png`, timeout: 45_000 });
}

async function language(page: Page, index: number) {
  await page.locator(".hud-language").click();
  await page.locator("#hud-languages button").nth(index).click();
}

try {
  for (const [width, height] of [
    [1280, 900],
    [768, 850],
    [375, 812],
  ]) {
    if (process.env.D3_WIDTH && width !== Number(process.env.D3_WIDTH)) continue;
    const { page, requests, errors } = await open(width, height, "mock");
    await page
      .locator(".loading-bg")
      .waitFor({ state: "attached", timeout: 45_000 });
    await shot(page, `${width}-veu`);
    await ready(page);
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    const lazy = ["/arena/", "/reviews/", "/world/world-6", "/console/"];
    assert.deepEqual(
      requests.filter(
        (path) => path.startsWith("/art/v3/") && lazy.some((part) => path.includes(part)),
      ),
      [],
    );
    assert.equal(await page.locator(".world .world-art").count(), 6);
    const worlds = await page.locator(".world").evaluateAll((nodes) =>
      nodes.map((node) => {
        const box = node.getBoundingClientRect();
        return [box.top, box.bottom];
      }),
    );
    assert.ok(
      worlds.every(([top], i) => i === 0 || Math.abs(worlds[i - 1][1] - top) < 1),
      JSON.stringify(worlds),
    );
    await shot(page, `${width}-hero`);

    await go(page, "#recursos", Math.round(height * 0.4));
    assert.equal(await page.locator("#recursos .story-desk").count(), 0);
    await shot(page, `${width}-cap2-cap3`);
    if (width === 1280) {
      for (const [i, id] of [
        "inicio",
        "certificacoes",
        "recursos",
        "revisao",
        "mentor",
        "arena",
        "ranking",
        "partida",
      ].entries()) {
        await go(page, `#${id}`, 130);
        await shot(page, `capitulo-${i + 1}`);
      }
    }

    await go(page, ".feature-layout", 132);
    await page.locator(".cartridge").nth(1).focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    const screen = await page.locator(".feature-console").evaluate((machine) => {
      const image = machine.querySelector(".console-machine > img")!.getBoundingClientRect();
      const preview = machine.querySelector("#console-preview")!.getBoundingClientRect();
      return [
        preview.x - image.x - image.width / 4,
        preview.y - image.y - image.height / 4,
        preview.width - image.width / 2,
        preview.height - image.height / 2,
      ];
    });
    assert.ok(
      screen.every((delta) => Math.abs(delta) < 1),
      JSON.stringify(screen),
    );
    await shot(page, `${width}-console`);

    await go(page, ".arena-game", 135);
    const target = page.locator(".boss-target");
    await target.locator('[data-sheet$="boss-xl-idle.png"]').waitFor();
    assert.equal(
      await target.locator(".boss-body").evaluate((sprite) => {
        const cell = sprite.querySelector<HTMLElement>(".sprite-cell")!;
        return Number.parseInt(cell.style.backgroundSize) / Number.parseInt(cell.style.width);
      }),
      8,
    );
    for (const hp of [3, 2, 1, 0]) {
      await page.locator(`.arena-game[data-hp="${hp}"]`).waitFor();
      if (hp > 0) {
        await page.waitForFunction(
          () => document.querySelector(".boss-target")?.getAttribute("aria-disabled") === "false",
        );
        await page.waitForTimeout(200);
      } else {
        await page.waitForTimeout(300);
        await shot(page, `${width}-arena-critico`);
        await page.waitForTimeout(880);
      }
      await shot(page, `${width}-arena-hp${hp}`);
      if (hp > 0) await target.press("Enter");
    }

    await page.locator('.arena-game[data-hp="3"]').waitFor();
    await go(page, "#depoimentos", 136);
    assert.equal(await page.locator(".landing-reviews-track").count(), 2);
    await shot(page, `${width}-depoimentos`);
    await page.locator(".hud-language").click();
    await shot(page, `${width}-idioma`);
    await page.keyboard.press("Escape");

    if (width === 1280) {
      for (const [index, locale] of ["pt-BR", "en", "es"].entries()) {
        await language(page, index);
        assert.equal(await page.locator("html").getAttribute("lang"), locale);
        for (const [id, text] of [
          ["#recursos .readable-label", ["CAPÍTULO", "CHAPTER", "CAPÍTULO"][index]],
          [
            ".cert-section > .readable-label",
            ["CERTIFICAÇÕES", "CERTIFICATIONS", "CERTIFICACIONES"][index],
          ],
          [".arena-copy .readable-label", ["CAPÍTULO", "CHAPTER", "CAPÍTULO"][index]],
        ]) {
          const label = page.locator(id);
          assert.ok((await label.innerText()).includes(text));
          await label.evaluate((node) => {
            (node as HTMLElement).style.fontSize = "40px";
          });
          await label.screenshot({ path: `${output}/tipo-${locale}-${text}.png` });
          await label.evaluate((node) => {
            (node as HTMLElement).style.removeProperty("font-size");
          });
        }
      }
    }
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.locator(".hud-xp.is-complete").waitFor();
    await page.waitForTimeout(600);
    await shot(page, `${width}-footer`);
    assert.ok(
      !requests.some(
        (path) => path.includes("world-seam-test") || path.includes("footer-compatibility-preview"),
      ),
    );
    assert.deepEqual(errors, []);
    await page.close();

    const empty = await open(width, height, "empty");
    await ready(empty.page);
    await go(empty.page, "#depoimentos", 136);
    assert.equal(await empty.page.locator(".landing-review").count(), 0);
    await empty.page.locator(".review-empty img[src*='empty-chest']").waitFor();
    await shot(empty.page, `${width}-depoimentos-vazio`);
    assert.deepEqual(empty.errors, []);
    await empty.page.close();
    console.log(
      `Firefox ${width}px passou. Emendas sem intervalo, arte distante adiada, tela 25%/25%/50%/50%, Arena HP 3/2/1/0 e depoimentos preenchidos/vazios.`,
    );
  }

  const matrix = await open(900, 900, "mock");
  await ready(matrix.page);
  await matrix.page.route(`${origin}/sprite-preview.js`, (route) =>
    route.fulfill({
      path: process.env.D3_SPRITE_PREVIEW ?? "/tmp/awlq-d3-sprite-preview.js",
      contentType: "text/javascript",
    }),
  );
  await matrix.page.evaluate(async () => {
    history.replaceState(null, "", "?nimbo=d3");
    const modulePath = "/sprite-preview.js";
    await import(modulePath);
  });
  await matrix.page.waitForFunction(
    () => document.querySelectorAll("#anchor-matrix [data-sheet]").length === 24,
  );
  await matrix.page
    .locator("#anchor-matrix")
    .screenshot({ path: `${output}/nimbo-seis-niveis.png` });
  await matrix.page.close();
  console.log("Firefox renderizou os seis níveis de Nimbo em quatro poses.");

  const v2 = await open(1280, 900, "v2");
  await ready(v2.page);
  assert.equal(
    v2.requests.filter((path) => path.startsWith("/art/v3/") && path.endsWith(".png")).length,
    0,
  );
  await go(v2.page, "#recursos", 132);
  await v2.page.locator(".chapter-bg[src*='/v2/']").first().waitFor();
  await go(v2.page, ".feature-layout", 135);
  await v2.page.locator(".console-machine > img[src*='/v2/']").waitFor();
  await shot(v2.page, "fallback-v2");
  assert.deepEqual(v2.errors, []);
  await v2.page.close();
  console.log("Firefox com manifesto 404 passou. Console e fundos V2, zero requisições a PNGs V3.");
} finally {
  await browser.close();
}
