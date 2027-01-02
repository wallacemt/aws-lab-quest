import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { getNightModeArt, NIGHT_MODE_ART } from "@/components/layout/place-art";

describe("variantes noturnas das artes de modo", () => {
  it("resolve a variante registrada, inclusive o lugar que reaproveita arte", () => {
    expect(getNightModeArt("simulado")).toBe("simulado-night.webp");
    expect(getNightModeArt("quest")).toBe("lab-night.webp");
  });

  it("devolve nulo para um lugar desconhecido", () => {
    expect(getNightModeArt("unknown")).toBeNull();
  });

  it("só permite registrar variante cuja arte existe", () => {
    for (const variant of Object.values(NIGHT_MODE_ART)) {
      expect(existsSync(`public/town/modes/${variant}-night.webp`)).toBe(true);
    }
  });
});
