import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fixture } from "./landing-fixture";

const modulePath = process.env.PLAYWRIGHT_MODULE;
if (!modulePath) throw new Error("Defina PLAYWRIGHT_MODULE com o caminho do playwright-core.");
// @ts-expect-error O Playwright é fornecido pelo ambiente de verificação.
const { firefox } = (await import(modulePath)) as typeof import("playwright-core");
const output = process.env.F3_CAPTURES ?? "/tmp/awlq-f3-firefox";
const origin = "http://127.0.0.1:4178";
const browser = await firefox.launch({
  firefoxUserPrefs: {
    "widget.gtk.overlay-scrollbars.enabled": false,
    "widget.non-native-theme.scrollbar.style": 4,
  },
  executablePath: process.env.FIREFOX_BINARY,
  timeout: 90_000,
});
await mkdir(output, { recursive: true });

type Page = Awaited<ReturnType<typeof browser.newPage>>;

async function open(
  width: number,
  height: number,
  mode: "mock" | "404" | "fallback",
  reduce = false,
) {
  console.log("Abrindo", width, mode);
  const page = await browser.newPage({
    locale: "pt-BR",
    viewport: { width, height },
    reducedMotion: reduce ? "reduce" : "no-preference",
  });
  const warnings: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "warning") warnings.push(message.text());
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => {
    errors.push(error.message);
    if (process.env.F3_TRACE) console.error(error);
  });
  const requests: string[] = [];
  const badge = "/art/stats/certificacoes.png";
  await page.route(`${origin}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    if (process.env.F3_TRACE && pathname.startsWith("/art/v4/")) console.log(pathname);
    requests.push(pathname);
    if (mode === "fallback" && pathname === "/art/v4/manifest.json")
      return route.fulfill({ status: 404 });
    if (pathname === "/api/public/landing") {
      await new Promise((resolve) => setTimeout(resolve, mode === "404" ? 1650 : 200));
      if (mode === "404") return route.fulfill({ status: 404, body: "" });
      const data = fixture(0);
      data.certifications.forEach((cert) => {
        cert.badgeImageUrl = origin + badge;
      });
      return route.fulfill({ json: data });
    }
    const dist = process.env.F3_DIST ?? "dist";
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
  await page.goto(origin, { waitUntil: "commit", timeout: 60_000 });
  page.setDefaultTimeout(30_000);
  return { page, warnings, errors, requests };
}

async function ready(page: Page) {
  await page.locator(".landing.is-entered").waitFor({ timeout: 60_000 });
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
  await page.waitForTimeout(process.env.F3_ASSERT_ONLY === "1" ? 200 : 450);
}

async function shot(page: Page, name: string) {
  if (process.env.F3_ASSERT_ONLY === "1") return;
  await page.screenshot({ path: `${output}/${name}.png`, timeout: 60_000 });
}

const failures: string[] = [];
const scenes = [
  ["cap2", "#certificacoes"],
  ["cap4", "#revisao"],
  ["cap5", "#mentor"],
  ["cap6", "#arena"],
  ["cap8", "#partida"],
  ["console", ".feature-layout"],
  ["cta", ".final-content"],
  ["footer", "#rodape"],
] as const;

async function checkArt(page: Page, selector: string, fitViewport = false) {
  const issues = await page
    .locator(selector)
    .first()
    .evaluate((scope, fitViewport) => {
      const problems: string[] = [];
      const stage = scope.getBoundingClientRect();
      const viewport = {
        left: 0,
        top: 0,
        right: document.documentElement.clientWidth,
        bottom: innerHeight,
      };
      const outside = (
        box: DOMRect,
        bounds: Pick<DOMRect, "left" | "right" | "top" | "bottom">,
        axis: "x" | "y",
      ) =>
        axis === "x"
          ? box.left < bounds.left - 2 || box.right > bounds.right + 2
          : box.top < bounds.top - 2 || box.bottom > bounds.bottom + 2;
      for (const art of scope.querySelectorAll<HTMLElement>('[data-art], img[src^="/art/"]')) {
        const box = art.getBoundingClientRect();
        const name = art.dataset.art ?? art.getAttribute("src");
        if (!box.width || !box.height || getComputedStyle(art).visibility === "hidden") continue;
        const rail = art.closest(".cert-marquee, .landing-reviews-window");
        const shared = scope.classList.contains("footer-shared") && art.closest(".night-scene");
        if ((!shared && outside(box, stage, "y")) || (!rail && outside(box, stage, "x")))
          problems.push(`${name} excede ${scope.className || scope.id}`);
        if ((!rail && outside(box, viewport, "x")) || (fitViewport && outside(box, viewport, "y")))
          problems.push(`${name} excede a viewport`);
        for (
          let parent = art.parentElement;
          parent && scope.contains(parent);
          parent = parent.parentElement
        ) {
          const { overflowX, overflowY } = getComputedStyle(parent);
          const bounds = parent.getBoundingClientRect();
          if (
            (parent !== rail && overflowX !== "visible" && outside(box, bounds, "x")) ||
            (overflowY !== "visible" && outside(box, bounds, "y"))
          ) {
            problems.push(`${name} cortado por ${parent.className || parent.id}`);
          }
        }
      }
      return problems;
    }, fitViewport);
  failures.push(...issues.map((issue) => `${page.viewportSize()?.width}px ${selector}: ${issue}`));
}

async function checkConsole(page: Page) {
  const machine = page.locator(".feature-console");
  const delta = await machine.evaluate((node) => {
    const frame = node.querySelector(".console-machine > img")!.getBoundingClientRect();
    const screen = node.querySelector("#console-preview")!.getBoundingClientRect();
    const scanlines = node.querySelector(".console-bezel")!;
    return [
      screen.x - frame.x - frame.width / 4,
      screen.y - frame.y - frame.height / 4,
      screen.width - frame.width / 2,
      screen.height - frame.height / 2,
      1 - Number(getComputedStyle(scanlines).opacity),
    ];
  });
  assert.ok(
    delta.every((value) => Math.abs(value) < 1),
    JSON.stringify(delta),
  );
  assert.match(
    (await machine.locator(".console-machine > img").getAttribute("src")) ?? "",
    /console-xl-screen-frame/,
  );
  await page.locator(".cartridge").nth(1).press("Enter");
  assert.equal(await page.locator(".cartridge").nth(1).getAttribute("aria-pressed"), "true");
  assert.match((await page.locator(".console-open").getAttribute("href")) ?? "", /\/lab$/);
  const overflow = await page
    .locator("#console-preview")
    .evaluate((node) => node.scrollHeight - node.clientHeight);
  if (overflow > 2)
    failures.push(
      `${page.viewportSize()?.width}px: o conteúdo do console excede a tela em ${overflow}px`,
    );
}

async function imageReady(page: Page, selector: string) {
  await page.locator(selector).evaluate((node: HTMLImageElement) => node.decode());
}

async function verify(width: number, height: number) {
  const missing = await open(width, height, "404");
  const loader = missing.page.locator(".loading-v4 img");
  await loader.waitFor();
  await imageReady(missing.page, ".loading-v4 img");
  const landscape = width > height;
  assert.match(
    await loader.evaluate((img: HTMLImageElement) => img.currentSrc),
    landscape ? /loading-sky-16x9/ : /loading-sky-portrait/,
  );
  await checkArt(missing.page, ".loading-screen", true);
  await shot(missing.page, width + "-loading");
  await ready(missing.page);
  assert.doesNotMatch(
    await missing.page.locator("body").innerText(),
    /404|api (?:do app )?(?:unavailable|indisponível|no disponible)/i,
  );
  assert.equal(await missing.page.locator(".final-proof").count(), 0);
  assert.deepEqual(missing.errors, []);
  await checkArt(missing.page, ".hero", true);
  await shot(missing.page, width + "-hero");
  const early = missing.requests.filter(
    (file) => file.startsWith("/art/v4/") && !file.includes("/loading/") && !file.endsWith(".json"),
  );
  if (early.length)
    failures.push(`${width}px: artes V4 requisitadas antes da rolagem: ${early.join(", ")}`);
  await missing.page.close();

  const { page, errors } = await open(width, height, "mock");
  await ready(page);
  assert.equal(await page.locator("html").getAttribute("lang"), "pt-BR");
  assert.equal(await page.locator(".final-proof li").count(), 2);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
    0,
  );
  for (const [name, selector] of scenes) {
    const offset = name === "console" ? (width >= 900 ? 116 : 100) : 0;
    await go(page, selector, offset);
    if (name === "console") {
      await checkConsole(page);
      await page.locator(".cartridge").nth(1).blur();
      await go(page, selector, offset);
    }
    if (["cap2", "cap4", "cap5"].includes(name))
      await checkArt(page, `${selector} .chapter-stage`, true);
    if (name === "cap6") {
      await imageReady(page, ".arena-v4-scene img");
      await page.locator(".boss-body[data-sheet]").waitFor();
    }
    if (name === "cap4") await page.locator(".flashcard .sprite[data-frame='0']").waitFor();
    if (name === "cap8" || name === "cta") {
      await imageReady(page, ".victory-scene img");
      await checkArt(page, "#partida");
      await page.locator(".victory-nimbo[data-sheet*='crowned']").waitFor();
    }
    if (name === "footer") {
      await imageReady(page, ".night-scene img");
      await checkArt(page, "#rodape");
      assert.equal(
        await page.locator(".footer-portals .sprite[data-art*='footer-portal-set']").count(),
        5,
      );
      await page.locator(".night-nimbo[data-sheet*='sleeping']").waitFor();
    }
    await shot(page, width + "-" + name);
  }

  await go(page, "#rodape", height * 0.47);
  const seam = await page.evaluate(() => {
    const cta = document.querySelector(".victory-scene img")!.getBoundingClientRect();
    const footer = document.querySelector(".night-scene img")!.getBoundingClientRect();
    const width = document.querySelector(".night-scene img")!.clientWidth;
    return {
      overlap: cta.bottom - footer.top,
      width,
      portrait: innerWidth <= 790,
      edge: footer.top,
    };
  });
  assert.ok(
    Math.abs(seam.overlap - seam.width * (seam.portrait ? 0.125 : 0.05)) < 1,
    JSON.stringify(seam),
  );
  await shot(page, width + "-emenda-cta-footer");

  await go(page, "#revisao", 0);
  await page.locator(".flashcard .sprite[data-frame='0']").waitFor();
  await page.locator(".flashcard .sprite").evaluate((node) => {
    const frames: string[] = [];
    const observer = new MutationObserver(() => {
      if (node instanceof HTMLElement && node.dataset.frame) frames.push(node.dataset.frame);
      node.setAttribute("data-observed-frames", frames.join(","));
    });
    observer.observe(node, { attributeFilter: ["data-frame"] });
  });
  await page.locator(".flashcard").press("Enter");
  assert.equal(await page.locator(".flashcard").getAttribute("aria-pressed"), "true");
  await page.waitForFunction(() =>
    document
      .querySelector(".flashcard .sprite")
      ?.getAttribute("data-observed-frames")
      ?.includes("3"),
  );
  await page.locator(".flashcard .sprite[data-frame='2']").waitFor();
  await page.locator(".flashcard").blur();
  await shot(page, width + "-flashcard-verso");

  await go(page, "#arena", 0);
  const menu = page.locator(".hud-menu");
  if (await menu.isVisible()) await menu.click();
  await page.locator('.hud-tab[href="#arena"]').click();
  await page.waitForFunction(() => location.hash === "#arena");
  await go(page, "#arena", 0);
  await page.evaluate(() => scrollBy(0, innerHeight * 0.18));
  await page.waitForTimeout(240);
  const stage = (await page.locator(".arena-game").boundingBox())!;
  assert.ok(Math.abs(stage.y) < 2 && Math.abs(stage.height - height) < 2, JSON.stringify(stage));
  let previousSize = Infinity;
  const boss = page.locator(".boss-target");
  for (const hp of [3, 2, 1, 0]) {
    await page.locator(`.arena-game[data-hp="${hp}"]`).waitFor();
    if (hp > 0) await page.locator('.boss-target[aria-disabled="false"]').waitFor();
    else await page.waitForTimeout(420);
    const actor = (await boss.locator(".boss-actor").boundingBox())!;
    assert.ok(actor.width < previousSize, JSON.stringify(actor));
    previousSize = actor.width;
    await checkArt(page, ".arena-game", true);
    assert.equal(await boss.evaluate((button) => getComputedStyle(button).boxShadow), "none");
    assert.equal(await boss.evaluate((button) => getComputedStyle(button).outlineStyle), "none");
    await shot(page, width + "-arena-hp" + hp);
    if (hp > 0) await boss.press("Enter");
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    `Firefox ${width} × ${height}: cenas, API 404, carregamento sob demanda e HP 3 → 2 → 1 → 0 verificados.`,
  );
}

async function verifyFallbacks() {
  const { page, errors } = await open(375, 812, "fallback", true);
  await page.locator(".loading-bg").waitFor();
  await ready(page);
  for (const [location, art] of [
    ["#arena", ".arena-background"],
    ["#partida", ".final-podium"],
    ["#rodape", ".footer-scene"],
    ["#revisao", ".flashcard-inner"],
  ]) {
    await go(page, location, 0);
    await page.locator(art).waitFor();
  }
  await checkConsoleFallback();
  assert.equal(
    await page.locator(".arena-game").evaluate((node) => getComputedStyle(node).position),
    "relative",
  );
  assert.deepEqual(errors, []);
  await page.close();

  async function checkConsoleFallback() {
    await go(page, ".feature-layout", 100);
    assert.match(
      (await page.locator(".console-machine > img").getAttribute("src")) ?? "",
      /v3\/console\/console-xl/,
    );
  }

  const ultra = await open(2560, 1080, "404", true);
  await imageReady(ultra.page, ".loading-v4 img");
  assert.match(
    await ultra.page.locator(".loading-v4 img").evaluate((img: HTMLImageElement) => img.currentSrc),
    /ultrawide/,
  );
  await shot(ultra.page, "2560-loading");
  await ultra.page.close();

  const motion = await open(375, 812, "mock", true);
  await ready(motion.page);
  await go(motion.page, "#arena", 0);
  assert.equal(
    await motion.page.locator(".arena-game").evaluate((node) => getComputedStyle(node).position),
    "relative",
  );
  await motion.page.waitForTimeout(8300);
  assert.equal(motion.requests.filter((file) => file.includes("arena-flash-")).length, 0);
  await go(motion.page, "#revisao", 0);
  await motion.page.locator(".flashcard").press("Enter");
  assert.equal(await motion.page.locator(".flashcard .sprite").getAttribute("data-frame"), "2");
  await motion.page.close();
  console.log("Fallback sem manifesto V4, loading ultrawide e movimento reduzido verificados.");
}

try {
  console.log(`Firefox ${browser.version()}`);
  const widths = [
    [1920, 1080],
    [1280, 900],
    [768, 850],
    [375, 812],
  ].filter(([width]) => !process.env.F3_WIDTH || width === Number(process.env.F3_WIDTH));
  for (const [width, height] of widths) {
    try {
      await verify(width, height);
    } catch (error) {
      failures.push(`${width}px: ${error instanceof Error ? error.stack : error}`);
    }
  }
  if (failures.length) console.error([...new Set(failures)].join("\n"));
  assert.deepEqual(
    [...new Set(failures)],
    [],
    "Foram encontrados recortes ou estouros no enquadramento.",
  );
  if (!process.env.F3_WIDTH) await verifyFallbacks();
  console.log("Verificação automática de cortes sem falhas.");
} finally {
  await browser.close();
}
