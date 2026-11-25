// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createFlashcard, updateFlashcard, success } = vi.hoisted(() => ({
  createFlashcard: vi.fn(), updateFlashcard: vi.fn(), success: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success } }));
vi.mock("@/features/retention/services/retention-api", () => ({ createFlashcard, updateFlashcard }));

import { CreateFlashcardFromQuestion } from "@/features/retention/components/CreateFlashcardFromQuestion";

const seed = { questionId: "q1", statement: "Qual serviço armazena objetos?", correctOptionsText: ["Amazon S3"], correctExplanation: "Armazenamento de objetos.", topic: "Armazenamento" };
const card = { id: "f1", front: seed.statement, back: "Resposta: Amazon S3\n\nArmazenamento de objetos.", hint: null, source: "USER_CREATED", awsServiceId: null, topic: seed.topic, easeFactor: 2.5, intervalDays: 0, dueAt: new Date().toISOString(), suspended: false };

beforeEach(() => vi.clearAllMocks());
afterEach(() => cleanup());

describe("CreateFlashcardFromQuestion", () => {
  it("creates the prefilled card from preview and remembers the created state", async () => {
    createFlashcard.mockResolvedValue({ card, alreadyExisted: false, summaryQueued: false });
    render(<CreateFlashcardFromQuestion seed={seed} questionNumber={3} />);
    fireEvent.click(screen.getByRole("button", { name: /CRIAR FLASHCARD/ }));
    expect(await screen.findByText("PERGUNTA · FRENTE")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "CRIAR FLASHCARD" }).at(-1)!);
    await waitFor(() => expect(createFlashcard).toHaveBeenCalledWith(expect.objectContaining({ sourceQuestionId: "q1", front: seed.statement })));
    expect(success).toHaveBeenCalledWith("Flashcard criado", expect.objectContaining({ description: "Ele já está na sua esteira de revisão." }));
    expect(screen.getByRole("button", { name: "FLASHCARD CRIADO" })).toBeTruthy();
  });

  it("shows the existing card as an editable state after a 409 response", async () => {
    createFlashcard.mockResolvedValue({ card, alreadyExisted: true, hasAutoCard: true });
    render(<CreateFlashcardFromQuestion seed={seed} />);
    fireEvent.click(screen.getByRole("button", { name: /CRIAR FLASHCARD/ }));
    fireEvent.click(await screen.findByRole("button", { name: "CRIAR FLASHCARD" }));
    expect(await screen.findByText("Você já criou um flashcard desta questão. Ele está aqui embaixo.")).toBeTruthy();
    expect(screen.getByText("Esta questão também tem um card automático na sua esteira.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "VER FLASHCARD", hidden: true })).toBeTruthy();
    expect(screen.getByText(seed.statement)).toBeTruthy();
  });
});
