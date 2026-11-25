/**
 * F5.2 (AC-34) — createFlashcard client: a 409 "already exists" response
 * must not be thrown as a generic error; it comes back as
 * `{ card, alreadyExisted: true }` so the UI can show the "already exists"
 * state instead of a failure toast.
 */
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createFlashcard } from "@/features/retention/services/retention-api";

const originalFetch = global.fetch;
const mockFetch = vi.fn();

beforeEach(() => {
  global.fetch = mockFetch as unknown as typeof fetch;
  mockFetch.mockReset();
});

afterEach(() => {
  global.fetch = originalFetch;
});

describe("createFlashcard", () => {
  it("returns alreadyExisted: true on 409 instead of throwing", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: "Flashcard ja existe para esta questao.", card: { id: "card-1" }, hasAutoCard: false }),
    });

    const result = await createFlashcard({ front: "f", back: "b", sourceQuestionId: "q-1" });

    expect(result.alreadyExisted).toBe(true);
    expect(result.card).toEqual({ id: "card-1" });
    expect(result.hasAutoCard).toBe(false);
  });

  it("returns alreadyExisted: false and the card on 201", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ card: { id: "card-2" }, hasAutoCard: true, summaryQueued: true }),
    });

    const result = await createFlashcard({ front: "f", back: "b", sourceQuestionId: "q-1" });

    expect(result.alreadyExisted).toBe(false);
    expect(result.card).toEqual({ id: "card-2" });
    expect(result.hasAutoCard).toBe(true);
    expect(result.summaryQueued).toBe(true);
  });

  it("still throws on a genuine error status (e.g. 400)", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: "sourceQuestionId invalido." }),
    });

    await expect(createFlashcard({ front: "f", back: "b", sourceQuestionId: "bad" })).rejects.toThrow("API error 400");
  });
});
