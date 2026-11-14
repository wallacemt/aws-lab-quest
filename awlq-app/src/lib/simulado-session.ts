import "server-only";
import { redis } from "@/lib/redis";
import type { SimulatedExamSession, SimuladoDraft } from "@/lib/types";

export type ActiveSimuladoSession = { session: SimulatedExamSession; draft: SimuladoDraft | null };
const TTL_SECONDS = 24 * 60 * 60;
const keyFor = (userId: string) => `simulado:active:${userId}`;

export async function getActiveSimuladoSession(userId: string): Promise<ActiveSimuladoSession | null> {
  if (!redis) return null;
  try {
    const value = await redis.get(keyFor(userId));
    return value ? (JSON.parse(value) as ActiveSimuladoSession) : null;
  } catch (error) {
    console.error("[simulado-session] read failed:", error);
    return null;
  }
}

export async function setActiveSimuladoSession(userId: string, payload: ActiveSimuladoSession): Promise<boolean> {
  if (!redis) return false;
  try {
    await redis.set(keyFor(userId), JSON.stringify(payload), "EX", TTL_SECONDS);
    return true;
  } catch (error) {
    console.error("[simulado-session] write failed:", error);
    return false;
  }
}

export async function clearActiveSimuladoSession(userId: string): Promise<void> {
  if (!redis) return;
  try {
    await redis.del(keyFor(userId));
  } catch (error) {
    console.error("[simulado-session] delete failed:", error);
  }
}
