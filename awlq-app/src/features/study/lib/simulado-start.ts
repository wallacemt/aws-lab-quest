import type { RulesConsentMap } from "@/types/questions";

export function isRulesConsentValid(map: RulesConsentMap, scope: string, now: number): boolean {
  const expiresAt = Date.parse(map[scope] ?? "");
  return Number.isFinite(expiresAt) && expiresAt > now;
}
