// @vitest-environment jsdom
import { existsSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { getAppPlace } from "@/components/layout/app-places";
import { PlaceCover } from "@/components/layout/PlaceCover";
import { PLACE_NAMES } from "@/features/utils/home-places";

afterEach(cleanup);

describe("lugar da rota no cabeçalho", () => {
  it("a home é a própria cidade, sem botão de voltar", () => {
    expect(getAppPlace("/home")).toBeNull();
    expect(getAppPlace(null)).toBeNull();
  });

  it.each([
    ["/simulado", "Simulado", "/home"],
    ["/simulado/configurar", "Configurar", "/simulado"],
    ["/simulado/historico/abc", "Simulado", "/history"],
    ["/revisao/S3", "Revisão", "/revisao"],
    ["/players/u1", "Jogador", "/leaderboard"],
    ["/minha-conta/privacidade", "Privacidade", "/profile"],
    ["/leaderboard", "Ranking", "/home"],
    ["/quest", "Quest", "/lab"],
    ["/lab/colar", "Colar um lab", "/lab"],
    ["/lab/site-estatico-seguro", "Labs", "/lab"],
  ])("%s mostra %s e volta para %s", (path, title, back) => {
    expect(getAppPlace(path)).toMatchObject({ title, back: { href: back } });
  });

  it("só os modos têm capa", () => {
    expect(getAppPlace("/leaderboard")?.place).toBeUndefined();
    render(<PlaceCover place={getAppPlace("/simulado")!} />);
    expect(screen.getByText("Casa das provas")).toBeTruthy();
  });
});

// Regra do DESIGN.md: todo modo de estudo tem uma arte só dele.
it("cada modo tem a sua arte dedicada", () => {
  const missing = Object.keys(PLACE_NAMES).filter(
    (id) => !existsSync(`public/town/modes/${id}.webp`),
  );
  expect(missing).toEqual([]);
});
