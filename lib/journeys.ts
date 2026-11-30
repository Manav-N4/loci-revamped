import "server-only";
import type { Journey, LatLng, MomentOutcome } from "./types";

export const newJourneyId = () => `j-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const OUTCOMES = new Set(["heard", "skipped", "seen"]);

/** Accept only known fields with sane types from a client body. */
export function cleanJourney(b: Record<string, unknown>): Omit<Journey, "id" | "captureIds"> {
  const path = Array.isArray(b.path)
    ? (b.path as unknown[])
        .filter((p): p is LatLng => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === "number"))
        .slice(0, 5000)
    : [];
  const outcomes: Record<string, MomentOutcome> = {};
  if (b.outcomes && typeof b.outcomes === "object") {
    for (const [k, v] of Object.entries(b.outcomes as Record<string, unknown>)) {
      if (typeof v === "string" && OUTCOMES.has(v)) outcomes[k] = v as MomentOutcome;
    }
  }
  return {
    trailId: typeof b.trailId === "string" ? b.trailId : undefined,
    startedAt: typeof b.startedAt === "string" ? b.startedAt : "",
    endedAt: typeof b.endedAt === "string" ? b.endedAt : undefined,
    distanceM: typeof b.distanceM === "number" ? Math.max(0, Math.round(b.distanceM)) : 0,
    path,
    outcomes,
  };
}
