import { describe, expect, it } from "vitest";
import { isRulesConsentValid } from "@/features/study/lib/simulado-start";
import { canStartStage } from "@/features/jornada/lib/jornada-stage";

describe("jornada start rules", () => {
  it("accepts only an unexpired rules consent", () => {
    expect(isRulesConsentValid({ cert: "2026-11-27T12:00:00.000Z" }, "cert", Date.parse("2026-11-26T12:00:00.000Z"))).toBe(true);
    expect(isRulesConsentValid({ cert: "2026-11-26T12:00:00.000Z" }, "cert", Date.parse("2026-11-26T12:00:00.000Z"))).toBe(false);
    expect(isRulesConsentValid({}, "cert", Date.now())).toBe(false);
  });

  it("allows only the first incomplete stage", () => {
    const stage = { completed: false } as Parameters<typeof canStartStage>[0];
    expect(canStartStage(stage, 2, 2)).toBe(true);
    expect(canStartStage(stage, 3, 2)).toBe(false);
    expect(canStartStage({ ...stage, completed: true }, 2, 2)).toBe(false);
  });
});
