import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fixture } from "./landing-fixture";

const playwright = process.env.PLAYWRIGHT_MODULE;
if (!playwright)
  throw new Error("Defina PLAYWRIGHT_MODULE para o caminho do playwright-core instalado.");
const { firefox, chromium } = await import(playwright);
const apiPort = Number(process.env.B3_API_PORT ?? 4176);
const devPort = Number(process.env.B3_DEV_PORT ?? 4177);
const noListen = process.env.B3_NO_LISTEN === "1";
const origin = noListen ? "https://landing.example.test" : `http://127.0.0.1:${devPort}`;
const badgeUrl = noListen
  ? "https://badges.example.test/badge.png"
  : `http://127.0.0.1:${apiPort}/badge.png`;
const prefix = ".captures/awlq-b3";
await mkdir(".captures", { recursive: true });
const paths: string[] = [];
let mode = "mock";
let mock = noListen
  ? undefined
  : Bun.serve({
      hostname: "127.0.0.1",
      port: apiPort,
      async fetch(request) {
        const path = new URL(request.url).pathname;
        if (path === "/badge.png") return new Response(Bun.file("public/art/icons/conquistas.png"));
        if (path !== "/api/public/landing") return new Response(null, { status: 404 });
        const data = fixture(apiPort);
        if (mode === "empty") {
          data.reviews = [];
          data.reviewsSummary = { count: 0, average: null };
        }
        if (mode === "slow") await Bun.sleep(2400);
        return Response.json(data);
      },
    });
const viteLog = Bun.file(`${prefix}-vite.log`).writer();
const vite = noListen
  ? undefined
  : Bun.spawn(
      [
        "bun",
        "./node_modules/vite/bin/vite.js",
        "--host",
        "127.0.0.1",
        "--port",
        String(devPort),
        "--strictPort",
      ],
      {
        env: {
          ...process.env,
          VITE_DEV_API_TARGET: `http://127.0.0.1:${apiPort}`,
          VITE_APP_URL: "https://app.example.test",
          VITE_API_URL: "",
        },
        stdout: "pipe",
        stderr: "pipe",
      },
    );
const pipeLogs = Promise.all(
  (vite ? [vite.stdout, vite.stderr] : []).map(async (source) => {
    for await (const chunk of source) {
      viteLog.write(chunk);
      await viteLog.flush();
    }
  }),
);

async function newPage(browser: any, options?: object) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(7000);
  page.setDefaultNavigationTimeout(35000);
  if (!noListen) return page;
  await page.route("https://*.example.test/**", async (route: any) => {
    const url = new URL(route.request().url());
    if (url.href === badgeUrl) return route.fulfill({ path: "public/art/icons/conquistas.png" });
    const path = url.pathname;
    if (path === "/api/public/landing") {
      if (mode === "offline") return route.fulfill({ json: { upstreamError: "ECONNREFUSED" } });
      if (mode === "slow") await Bun.sleep(2400);
      const data = fixture(apiPort);
      data.certifications[0].badgeImageUrl = badgeUrl;
      data.certifications[1].badgeImageUrl = origin + "/art/stats/certificacoes.png";
      if (mode === "empty") {
        data.reviews = [];
        data.reviewsSummary = { count: 0, average: null };
      }
      return route.fulfill({ json: data });
    }
    if (path === "/art/v3/manifest.json") return route.fulfill({ json: {} });
    if (path === "/scripts/sprite-preview.tsx")
      return route.fulfill({ path: `${prefix}-sprite-preview.js`, contentType: "text/javascript" });
    if (path === "/") return route.fulfill({ path: "dist/index.html" });
    if (await Bun.file("dist" + path).exists()) return route.fulfill({ path: "dist" + path });
    return route.fulfill({ status: 404, body: "" });
  });
  return page;
}

async function start() {
  if (noListen) return;
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if ((await fetch(origin)).ok) return;
    } catch {}
    await Bun.sleep(250);
  }
  throw new Error("Vite não respondeu.");
}

async function shot(page: any, name: string, options: Record<string, unknown> = {}) {
  const path = `${prefix}-${name}.png`;
  await page.screenshot({ path, timeout: 12_000, ...options });
  paths.push(path);
  await writeFile(`${prefix}-capturas.txt`, paths.join("\n") + "\n");
}

async function go(page: any, selector: string, at = 110) {
  await page.locator(selector).first().waitFor({ state: "attached" });
  await page.evaluate(
    ([id, y]: [string, number]) => {
      const target = document.querySelector(id)!;
      window.scrollTo(0, Math.max(0, window.scrollY + target.getBoundingClientRect().top - y));
    },
    [selector, at],
  );
  await page.waitForTimeout(240);
}

async function waitIntro(page: any) {
  await page.locator(".landing.is-entered").waitFor({ timeout: 22_000 });
  await page.locator("#partida").waitFor({ state: "attached" });
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

function errors(page: any) {
  const found: string[] = [];
  page.on("pageerror", (error: Error) => found.push(error.message));
  page.on("console", (message: any) => {
    if (message.type() === "error") found.push(message.text());
  });
  return found;
}

async function viewport(browser: any, width: number, height: number) {
  const page = await newPage(browser, { locale: "pt-BR", viewport: { width, height } });
  const logs = errors(page);
  mode = "slow";
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  await page.locator(".loading-screen").waitFor();
  if (width !== 320) await shot(page, `${width}-intro-1`);
  if (width !== 320) {
    const transition = await page
      .waitForFunction(
        () => {
          const loader = document.querySelector<HTMLElement>(".loading-screen");
          const heroOpacity = parseFloat(
            document.querySelector<HTMLElement>(".hero-inner")?.style.opacity ?? "",
          );
          const opacity = document.documentElement.classList.contains("intro-view")
            ? parseFloat(document.documentElement.style.getPropertyValue("--intro-opacity"))
            : parseFloat(loader?.style.opacity ?? "");
          return (opacity < 0.96 && opacity > 0.12) || (heroOpacity > 0.4 && heroOpacity < 0.89);
        },
        undefined,
        { timeout: 8_000 },
      )
      .catch(() => null);
    if (transition) {
      await shot(page, `${width}-intro-2`);
      await page.waitForTimeout(175);
      await shot(page, `${width}-intro-3`);
    }
  }
  await waitIntro(page);
  const mockResponse = await page.evaluate(async () => {
    const response = await fetch("/api/public/landing");
    return { status: response.status, version: (await response.json()).version };
  });
  assert.deepEqual(mockResponse, { status: 200, version: "2.3.4" });
  mode = "mock";
  if (width !== 320) await shot(page, `${width}-intro-4-hero`);
  function horizontal() {
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  }
  assert.equal(await page.evaluate(horizontal), 0, `overflow em ${width}`);
  if (width === 320) {
    assert.deepEqual(logs, []);
    await page.close();
    console.log("Firefox 320: sem overflow/erros.");
    return;
  }

  const openMenu = async () => {
    if (width < 900) await page.locator(".hud-menu").click();
  };
  await openMenu();
  await page.locator(".hud-tab").first().hover();
  await shot(page, `${width}-header-hover`);
  if (width < 900) await page.keyboard.press("Escape");
  for (const id of ["certificacoes", "recursos", "arena", "ranking", "depoimentos"]) {
    await go(page, `#${id}`);
    await page.locator(`.hud-tab[href="#${id}"][aria-current]`).waitFor({ state: "attached" });
    await openMenu();
    await page.locator(`.hud-tab[href="#${id}"]`).focus();
    await shot(page, `${width}-header-${id}`);
    if (width < 900) await page.keyboard.press("Escape");
  }

  await go(page, ".cert-grid");
  await page.waitForFunction(() => {
    const img = document.querySelector<HTMLImageElement>(".cert-grid .cert-real");
    return !!img?.complete && img.naturalWidth > 0;
  });
  const badge = await page.locator(".cert-grid .cert-real").first().getAttribute("src");
  assert.equal(badge, badgeUrl);
  await shot(page, `${width}-certificacoes-acentos`);
  await go(page, "#recursos", Math.round(height * 0.42));
  await shot(page, `${width}-cap2-cap3`);
  await go(page, "#revisao", Math.round(height * 0.42));
  await shot(page, `${width}-cap3-cap4`);
  await go(page, ".feature-layout");
  assert.equal(await page.locator(".cartridge").count(), 18);
  const slots = page.locator(".cartridge");
  await slots.first().focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.evaluate(() => document.activeElement?.className), "cartridge");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(260);
  assert.equal(await page.locator('.cartridge[aria-pressed="true"]').count(), 1);
  await shot(page, `${width}-console`);

  await go(page, ".arena-game", 85);
  const target = page.locator(".boss-target");
  for (const hp of [3, 2, 1]) {
    await page.locator(`.arena-game[data-hp="${hp}"]`).waitFor();
    await page.waitForTimeout(hp === 3 ? 300 : 515);
    await shot(page, `${width}-arena-hp${hp}`);
    await page.waitForFunction(
      () => document.querySelector(".boss-target")?.getAttribute("aria-disabled") === "false",
    );
    if (hp === 3) await target.click();
    else {
      await target.focus();
      await page.keyboard.press("Enter");
    }
  }
  await page.locator(".arena-game[data-hp='0']").waitFor();
  await page.waitForTimeout(730);
  await shot(page, `${width}-arena-loot`);
  await page.locator(".arena-game[data-hp='3']").waitFor();

  await go(page, "#depoimentos");
  assert.equal(await page.locator(".landing-reviews-track").count(), 2);
  assert.match(await page.locator(".review-heading").innerText(), /4,8/);
  assert.match(
    await page.locator(".review-write").getAttribute("href"),
    /^(?:https:\/\/app\.example\.test)?\/avaliar$/,
  );
  await shot(page, `${width}-depoimentos-mock`);
  await go(page, ".stats-section");
  assert.equal(await page.locator(".stat .sr-only").first().innerText(), "12.345");
  assert.equal(await page.locator(".levels-grid li").count(), 6);
  assert.equal(await page.locator(".achievement-card").count(), 1);
  assert.equal(await page.locator(".release").count(), 1);

  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.locator(".hud-xp.is-complete").waitFor();
  assert.equal(await page.locator(".hud-xp progress").getAttribute("value"), "100");
  await shot(page, `${width}-xp-completa`);
  await page.evaluate(() => scrollBy(0, -480));
  await page.locator(".hud-xp.is-complete").waitFor({ state: "detached" });
  for (const [lang, heading] of [
    ["en", "Reviews"],
    ["es", "Reseñas"],
  ]) {
    await go(page, "#inicio");
    await page.locator(".hud-language").click();
    await page.locator(`#hud-languages button[lang="${lang}"]`).click();
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    assert.equal(await page.locator("#reviews-title").innerText(), heading);
    await go(page, "#depoimentos");
    await openMenu();
    await shot(page, `${width}-idioma-${lang}`);
    if (width < 900) await page.keyboard.press("Escape");
  }
  assert.equal(await page.evaluate(horizontal), 0);
  assert.deepEqual(logs, []);
  console.log(
    `Firefox ${width}: payload 200, selo remoto, 18 recursos, 6 níveis, conquista, changelog, arena, 100% XP e idiomas, sem erros.`,
  );

  mode = "empty";
  await page.locator(".hud-language").click();
  await page.locator('#hud-languages button[lang="pt-BR"]').click();
  await page.reload();
  await waitIntro(page);
  await go(page, "#depoimentos");
  await page.getByText("Seja o primeiro a avaliar").waitFor();
  assert.equal(await page.locator(".landing-review").count(), 0);
  await shot(page, `${width}-depoimentos-vazio`);
  assert.deepEqual(logs, []);
  await page.close();
}

async function spriteTest(browser: any) {
  const page = await newPage(browser, { viewport: { width: 900, height: 875 } });
  await page.goto(origin);
  await waitIntro(page);
  await page.evaluate(async () => {
    const moduleUrl = "/scripts/sprite-preview.tsx";
    await import(moduleUrl);
  });
  const frame = page.locator("#sprite-loop .sprite");
  await frame.locator(".sprite-cell").waitFor();
  await page.waitForFunction(
    () => document.querySelectorAll("#anchor-matrix [data-sheet]").length === 24,
  );
  const rect = await frame.boundingBox();
  for (const index of [0, 1, 2]) {
    for (let attempt = 0; attempt < 5; attempt++) {
      await page.waitForFunction(
        (n: number) =>
          document.querySelector<HTMLElement>("#sprite-loop .sprite")?.dataset.frame === String(n),
        index,
      );
      await shot(page, `nimbo-frame-${index}`, { clip: rect });
      if ((await frame.getAttribute("data-frame")) === String(index)) break;
      if (attempt === 4) throw new Error(`Frame ${index} avançou durante captura`);
    }
  }
  const matrix = await page.locator("#anchor-matrix").boundingBox();
  await shot(page, "nimbo-ancoras-4x6", { clip: matrix });
  await page.close();
}

async function profile(browser: any, name: string) {
  const page = await newPage(browser, { viewport: { width: 1280, height: 850 } });
  const logs = errors(page);
  await page.goto(origin);
  await waitIntro(page);
  await page.evaluate(() => {
    if (!PerformanceObserver.supportedEntryTypes.includes("longtask")) return;
    const entries: number[] = [];
    const observer = new PerformanceObserver((list) =>
      entries.push(...list.getEntries().map(({ duration }) => duration)),
    );
    observer.observe({ type: "longtask" });
    Object.assign(window, { b3Entries: entries });
  });
  for (let i = 0; i < 30; i++) {
    await page.mouse.wheel(0, 430);
    await page.waitForTimeout(115);
  }
  await page.waitForTimeout(500);
  const entries = await page.evaluate(() => (window as any).b3Entries ?? null);
  console.log(`${name}: longtask ${entries === null ? "indisponível" : JSON.stringify(entries)}`);
  assert.deepEqual(logs, []);
  await page.close();
}

try {
  await start();
  mode = "mock";
  const browser = await firefox.launch({ executablePath: process.env.FIREFOX_BINARY });
  try {
    if (process.env.B3_SMOKE !== "1") {
      for (const [width, height] of [
        [1280, 900],
        [768, 850],
        [375, 812],
        [320, 760],
      ]) {
        await viewport(browser, width, height);
      }
      await spriteTest(browser);
      await profile(browser, "Firefox");
    } else await viewport(browser, 1280, 900);
    mode = "offline";
    mock?.stop(true);
    const offline = await newPage(browser, {
      locale: "pt-BR",
      reducedMotion: "reduce",
      viewport: { width: 1280, height: 860 },
    });
    const logs = errors(offline);
    const warnings: string[] = [];
    offline.on("console", (message: { type(): string; text(): string }) => {
      if (message.type() === "warning") warnings.push(message.text());
    });
    await offline.goto(origin);
    await waitIntro(offline);
    assert.doesNotMatch(
      await offline.locator("body").innerText(),
      /ECONNREFUSED|API do app indisponível/,
    );
    assert.equal(
      warnings.some((warning) => warning.includes("Falha ao carregar os dados da landing")),
      !noListen,
    );
    await offline.locator(".cartridge").first().waitFor();
    assert.equal(await offline.locator(".cartridge").count(), 18);
    assert.deepEqual(logs, []);
    await shot(offline, "api-fallback");
    await offline.close();
    console.log("Firefox sem API: fallback silencioso na interface.");
  } finally {
    await browser.close();
  }
  if (process.env.CHROMIUM_BINARY && process.env.B3_SMOKE !== "1") {
    mode = "mock";
    if (!noListen)
      mock = Bun.serve({
        hostname: "127.0.0.1",
        port: apiPort,
        fetch: (request) =>
          new URL(request.url).pathname === "/badge.png"
            ? new Response(Bun.file("public/art/icons/conquistas.png"))
            : Response.json(fixture(apiPort)),
      });
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BINARY });
    try {
      await profile(browser, "Chromium");
    } finally {
      await browser.close();
    }
  }
} finally {
  mock?.stop(true);
  vite?.kill();
  await vite?.exited;
  await pipeLogs;
  await viteLog.end();
}
