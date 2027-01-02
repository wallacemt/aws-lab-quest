import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(path, "utf8");

describe("aposentadoria de imagens de fundo", () => {
  it("não aplica imagem de perfil nem sinaliza data-has-bg", () => {
    const themeApplier = source("src/components/ThemeApplier.tsx");
    expect(themeApplier).not.toContain("bgImageUrl");
    expect(themeApplier).not.toContain("data-has-bg");
  });

  it("preserva a arena e define cenários independentes do tema de cores", () => {
    const globals = source("src/app/globals.css");
    const shell = source("src/components/layout/shell.css");
    expect(globals).toContain("html[data-arena-bg] body");
    expect(shell).toContain("--scene-sky-day");
    expect(shell).toContain(".dark {");
    expect(shell).toContain("prefers-reduced-motion: reduce");
  });

  it("mantém a personalização e a API focadas em cores", () => {
    const tab = source("src/features/user/components/PersonalizationTab.tsx");
    const api = source("src/app/api/user/personalization/route.ts");
    expect(tab).not.toContain("Imagem de fundo");
    expect(tab).not.toContain("Enviar imagem");
    expect(api).toContain("bgImageUrl?: unknown");
    expect(api).not.toContain("data.bgImageUrl");
  });
});
