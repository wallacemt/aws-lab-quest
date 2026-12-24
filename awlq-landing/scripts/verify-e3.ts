import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fixture } from "./landing-fixture";

const modulePath = process.env.PLAYWRIGHT_MODULE;
if (!modulePath) throw new Error("Defina PLAYWRIGHT_MODULE com o caminho do playwright-core.");
// @ts-expect-error O Playwright é fornecido pelo ambiente de verificação.
const { firefox } = (await import(modulePath)) as typeof import("playwright-core");
const output = process.env.E3_CAPTURES ?? "/tmp/awlq-e3-firefox";
const origin = "http://127.0.0.1:4178";
const browser = await firefox.launch({
  firefoxUserPrefs: {
    "widget.gtk.overlay-scrollbars.enabled": false,
    "widget.non-native-theme.scrollbar.style": 4,
  },
  executablePath: process.env.FIREFOX_BINARY,
  timeout: 60_000,
});
await mkdir(output, { recursive: true });

type Page = Awaited<ReturnType<typeof browser.newPage>>;

async function open(width: number, height: number, mode: "mock" | "404") {
  if (process.env.E3_TRACE) console.log("Abrindo", width, mode);
  const page = await browser.newPage({ locale: "pt-BR", viewport: { width, height } });
  const warnings: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "warning") warnings.push(message.text());
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => {
    errors.push(error.message);
    if (process.env.E3_TRACE) console.error(error);
  });
  const badge = "/art/stats/certificacoes.png";
  await page.route(`${origin}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    if (process.env.E3_TRACE) console.log(pathname);
    if (pathname === "/api/public/landing") {
      await new Promise((resolve) => setTimeout(resolve, 900));
      if (mode === "404") return route.fulfill({ status: 404, body: "" });
      const data = fixture(0);
      data.certifications.forEach((cert) => {
        cert.badgeImageUrl = origin + badge;
      });
      return route.fulfill({ json: data });
    }
    const dist = process.env.E3_DIST ?? "dist";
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
  return { page, warnings, errors };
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
  await page.waitForTimeout(process.env.E3_ASSERT_ONLY === "1" ? 200 : 450);
}

async function shot(page: Page, name: string) {
  if (process.env.E3_ASSERT_ONLY === "1") return;
  await page.screenshot({ path: `${output}/${name}.png`, timeout: 60_000 });
}

const baseline = process.env.E3_BEFORE === "1";
const expectDev = process.env.E3_DEV === "1";
const heroOnly = process.env.E3_HERO_ONLY === "1";
const failures: string[] = [];
const scenes = [
  ["cap2", "#certificacoes"],
  ["cap4", "#revisao"],
  ["flashcard", ".review-demo"],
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
        if (outside(box, stage, "y") || (!rail && outside(box, stage, "x")))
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
    const scanlines = node.querySelector(".console-scanlines")!;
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

async function verify(width: number, height: number) {
  const missing = await open(width, height, "404");
  await missing.page.locator(".loading-bg").waitFor();
  await missing.page.locator(".loading-bg").evaluate((image: HTMLImageElement) => image.decode());
  if (!baseline) await checkArt(missing.page, ".loading-screen", true);
  await shot(missing.page, width + "-loading");
  await ready(missing.page);
  if (!baseline) {
    assert.doesNotMatch(
      await missing.page.locator("body").innerText(),
      /404|api (?:do app )?(?:unavailable|indisponível|no disponible)/i,
    );
    assert.equal(await missing.page.locator(".final-proof").count(), 0);
    assert.equal(
      missing.warnings.some((warning) => warning.includes("Falha ao carregar os dados da landing")),
      expectDev,
    );
    assert.deepEqual(missing.errors, []);
    await checkArt(missing.page, ".hero", true);
    const sky = (await missing.page.locator(".layer-sky img").boundingBox())!;
    const hero = (await missing.page.locator(".hero").boundingBox())!;
    assert.ok(
      Math.abs(sky.height - hero.height) < 1 && Math.abs(sky.width - hero.width) < 1,
      "A arte do céu deve preencher o hero.",
    );
  }
  await shot(missing.page, width + "-hero-404");
  await missing.page.close();
  if (expectDev || heroOnly) {
    console.log(
      `Firefox ${width}px: API 404 com UI silenciosa${expectDev ? " e console.warn em desenvolvimento" : ""}.`,
    );
    return;
  }

  const { page, errors } = await open(width, height, "mock");
  await ready(page);
  await page.locator(".feature-layout").waitFor({ state: "attached" });
  if (!baseline) {
    assert.equal(await page.locator("html").getAttribute("lang"), "pt-BR");
    assert.ok((await page.locator(".final-proof li").count()) === 2);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
      0,
    );
    const worlds = await page.locator(".world").evaluateAll((nodes) =>
      nodes.map((node) => {
        const { top, bottom } = node.getBoundingClientRect();
        return { top, bottom };
      }),
    );
    assert.equal(worlds.length, 6);
    assert.ok(
      worlds.every(({ top }, i) => !i || Math.abs(worlds[i - 1].bottom - top) < 1),
      JSON.stringify(worlds),
    );
  }
  for (const [name, selector] of scenes) {
    const offset = baseline ? 86 : name === "console" ? (width >= 900 ? 116 : 100) : 0;
    if (!baseline && name === "flashcard") {
      await page.locator(".flashcard").press("Enter");
      assert.equal(await page.locator(".flashcard").getAttribute("aria-pressed"), "true");
      await page.locator(".flashcard").blur();
      await go(page, "#revisao", 0);
    } else await go(page, selector, offset);
    if (!baseline && name === "console") {
      await checkConsole(page);
      await page.locator(".cartridge").nth(1).blur();
      await go(page, selector, offset);
    }
    if (!baseline) {
      if (["cap2", "cap4", "cap5"].includes(name))
        await checkArt(page, `${selector} .chapter-stage`, true);
      else if (name === "footer") await checkArt(page, "#rodape", true);
      else if (name === "cta") await checkArt(page, "#partida", true);
    }
    await shot(page, width + "-" + name);
  }

  const boss = page.locator(".boss-target");
  if (baseline) await go(page, ".arena-game", 86);
  else {
    const menu = page.locator(".hud-menu");
    if (await menu.isVisible()) await menu.click();
    await page.locator('.hud-tab[href="#arena"]').click();
    await page.waitForFunction(
      () => Math.abs(document.getElementById("arena")!.getBoundingClientRect().top) < 2,
    );
    await page.evaluate(() => scrollBy(0, innerHeight * 0.18));
    await page.waitForTimeout(200);
    const stage = (await page.locator(".arena-game").boundingBox())!;
    assert.ok(Math.abs(stage.y) < 2 && Math.abs(stage.height - height) < 2, JSON.stringify(stage));
  }
  let previousSize = Infinity;
  for (const hp of [3, 2, 1, 0]) {
    await page.locator(`.arena-game[data-hp="${hp}"]`).waitFor();
    if (hp > 0) await page.locator('.boss-target[aria-disabled="false"]').waitFor();
    if (!baseline) {
      await page.waitForTimeout(hp === 0 ? 430 : 180);
      const size = (await boss.locator(".boss-actor").boundingBox())!.width;
      assert.ok(size < previousSize, `O boss aumentou no HP ${hp}: ${size}px.`);
      previousSize = size;
      await checkArt(page, ".arena-game", true);
      if (hp < 3) {
        assert.equal(await boss.evaluate((button) => getComputedStyle(button).boxShadow), "none");
        assert.equal(
          await boss.evaluate((button) => getComputedStyle(button).outlineStyle),
          "none",
        );
      }
    }
    await shot(page, width + "-arena-hp" + hp);
    if (hp > 0) await boss.press("Enter");
  }

  if (!baseline) {
    for (const selector of [
      "#certificacoes .cert-section",
      "#recursos .chapter-stage",
      ".feature-layout",
      "#ranking .chapter-stage",
      ".ranking-demo",
      ".level-section",
      ".achievements-section",
      "#biblioteca",
      ".stats-section",
      "#depoimentos",
      "#changelog",
    ]) {
      await go(page, selector, 108);
      await checkArt(page, selector);
      await shot(page, width + "-extra-" + selector.replaceAll(/[.#]/g, "").replaceAll(" ", "-"));
    }
    await go(page, "#revisao", 0);
    const top = page.getByRole("link", { name: "Voltar ao topo" });
    await top.focus();
    assert.equal(
      await page.locator("html").evaluate((node) => getComputedStyle(node).scrollbarColor),
      "rgb(117, 75, 161) rgb(253, 243, 227)",
    );
    assert.ok(
      (await page
        .locator(".scroll-indicator i")
        .evaluate((node) => Number(node.style.getPropertyValue("--scroll-progress")))) > 0,
    );
    await shot(page, width + "-rolagem");
    await top.press("Enter");
    await page.waitForFunction(() => scrollY < 2 && document.activeElement?.id === "inicio");
    assert.equal(await top.count(), 0);

    if (width === 375) {
      await page.locator(".hud-language").click();
      await page.locator('#hud-languages button[lang="es"]').click();
      assert.equal(await page.locator("html").getAttribute("lang"), "es");
      await page.reload();
      await ready(page);
      assert.equal(await page.locator("html").getAttribute("lang"), "es");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await go(page, "#revisao", 0);
      await page.getByRole("link", { name: "Volver arriba" }).press("Enter");
      assert.equal(await page.evaluate(() => scrollY), 0);
    }
  } else {
    await go(page, "#revisao", 86);
    await shot(page, width + "-rolagem");
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`Firefox ${width} × ${height} concluído`);
}

try {
  console.log(`Firefox ${browser.version()}`);
  const widths = [
    [1920, 1080],
    [1280, 900],
    [768, 850],
    [375, 812],
  ].filter(([width]) => !process.env.E3_WIDTH || width === Number(process.env.E3_WIDTH));
  for (const [width, height] of widths) await verify(width, height);
  assert.deepEqual(
    [...new Set(failures)],
    [],
    "Foram encontrados recortes ou estouros no enquadramento.",
  );
  if (!baseline) console.log("Verificação de enquadramento sem falhas.");
} finally {
  await browser.close();
}
