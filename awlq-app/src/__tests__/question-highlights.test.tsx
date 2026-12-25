// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuestionOptionsCard } from "@/features/study/components/QuestionOptionsCard";
import { fromHistorySnapshot } from "@/features/study/review/adapters";
import {
  addHighlight,
  locateHighlight,
  sanitizeHighlights,
  splitSentences,
  type QuestionHighlight,
} from "@/lib/question-highlights";
import { projectSnapshotForViewer, sanitizeSnapshotItem } from "@/lib/study-snapshot";

const TEXT = "Uma empresa usa S3. Ela quer o menor custo.";
const mark = (start: number, end: number, note?: string): QuestionHighlight => ({
  id: `statement-${start}-${end}`,
  field: "statement",
  start,
  end,
  quote: TEXT.slice(start, end),
  ...(note && { note }),
});

afterEach(() => {
  window.getSelection()?.removeAllRanges();
  cleanup();
});

describe("regras dos destaques", () => {
  it("une trechos sobrepostos e guarda as anotações", () => {
    const list = addHighlight(
      [mark(0, 11, "quem")],
      { field: "statement", start: 4, end: 18 },
      TEXT,
    );
    expect(list).toEqual([mark(0, 18, "quem")]);
  });

  it("não passa do limite por questão nem de tamanho", () => {
    const full = Array.from({ length: 10 }, (_, i) => mark(i * 2, i * 2 + 1));
    expect(addHighlight(full, { field: "A", start: 0, end: 2 }, "abc")).toBe(full);
    const none: QuestionHighlight[] = [];
    expect(addHighlight(none, { field: "A", start: 0, end: 401 }, "a".repeat(500))).toBe(none);
  });

  it("acha o trecho quando o texto mudou e desiste quando ele sumiu", () => {
    const saved = mark(20, 28);
    expect(locateHighlight(`Hoje: ${TEXT}`, saved)).toEqual({ start: 26, end: 34 });
    expect(locateHighlight("Outro texto", saved)).toBeNull();
  });

  it("divide em frases sem quebrar números e nomes com ponto", () => {
    const text = "Use a versão 1.2 do SDK. Qual serviço? example.com responde";
    expect(splitSentences(text).map(({ start, end }) => text.slice(start, end))).toEqual([
      "Use a versão 1.2 do SDK.",
      "Qual serviço?",
      "example.com responde",
    ]);
  });

  it("descarta dados malformados", () => {
    expect(
      sanitizeHighlights([
        mark(0, 11, "ok"),
        { ...mark(0, 11), field: "Z" },
        { ...mark(0, 11), end: 50 },
        { ...mark(0, 11), quote: 3 },
        null,
      ]),
    ).toEqual([mark(0, 11, "ok")]);
    expect(sanitizeHighlights("x")).toEqual([]);
  });
});

describe("destaques no histórico", () => {
  it("são salvos para o dono e escondidos do perfil público", () => {
    const { item } = sanitizeSnapshotItem({ questionId: "q1", highlights: [mark(0, 11, "nota")] });
    expect(item?.highlights).toEqual([mark(0, 11, "nota")]);
    expect(projectSnapshotForViewer([item!], "owner")[0].highlights).toHaveLength(1);
    expect(projectSnapshotForViewer([item!], "public")[0]).not.toHaveProperty("highlights");
  });

  it("histórico antigo, sem destaques, continua abrindo", () => {
    const { items } = fromHistorySnapshot(
      [
        {
          questionId: "q1",
          statement: TEXT,
          selectedOption: "A",
          correctOption: "A",
          options: { A: "S3" },
          explanations: {},
        },
      ],
      {
        id: "h",
        sessionType: "SIMULADO",
        title: "Simulado",
        completedAt: "2026-01-01",
        scorePercent: 0,
        gainedXp: 0,
      },
    );
    expect(items[0].highlights).toEqual([]);
  });
});

describe("destacar na questão", () => {
  const onSelect = vi.fn();
  function Exam() {
    const [highlights, setHighlights] = useState<QuestionHighlight[]>([]);
    return (
      <QuestionOptionsCard
        question={{
          id: "q1",
          statement: TEXT,
          questionType: "single",
          options: { A: "S3 Glacier Deep Archive", B: "EBS" },
          correctOption: "A",
          correctOptions: ["A"],
        }}
        answer={undefined}
        onSelect={onSelect}
        submitted={false}
        highlights={highlights}
        onHighlightsChange={setHighlights}
      />
    );
  }

  function select(text: string, from: number, to: number) {
    const node = screen.getByText(text).firstChild!;
    window.getSelection()!.setBaseAndExtent(node, from, node, to);
    fireEvent(document, new Event("selectionchange"));
  }

  it("destaca um trecho da alternativa sem marcá-la como resposta", () => {
    render(<Exam />);
    select("S3 Glacier Deep Archive", 3, 10);
    fireEvent.click(screen.getByText("S3 Glacier Deep Archive"));
    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Destacar trecho" }));
    const list = screen.getByRole("region", { name: "Destaques desta questão" });
    expect(within(list).getByText("Glacier")).toBeTruthy();
    expect(within(list).getByText("Alternativa A")).toBeTruthy();

    fireEvent.click(screen.getByText("S3 Glacier Deep Archive"));
    expect(onSelect).toHaveBeenCalledWith("A");
  });

  it("anota, remove e destaca por frase com o teclado", () => {
    render(<Exam />);
    const picker = screen.getByText("Destacar por frase").closest("details")!;
    picker.open = true;
    fireEvent(picker, new Event("toggle"));
    const sentence = screen.getByRole("button", { name: /Ela quer o menor custo/ });
    fireEvent.click(sentence);
    expect(sentence.getAttribute("aria-pressed")).toBe("true");

    const note = screen.getByRole("textbox", { name: /Anotação sobre/ }) as HTMLInputElement;
    fireEvent.change(note, { target: { value: "palavra-chave" } });
    expect(note.value).toBe("palavra-chave");

    fireEvent.click(screen.getByRole("button", { name: /Remover destaque/ }));
    expect(screen.queryByRole("region", { name: "Destaques desta questão" })).toBeNull();
    expect(sentence.getAttribute("aria-pressed")).toBe("false");
  });
});
