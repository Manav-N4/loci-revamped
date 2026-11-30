import type { Journey } from "./types";

const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** "today", "yesterday", "on Saturday", or "on 12 Nov", in IST. */
export function relDay(iso: string, now = new Date()) {
  const d = new Date(iso);
  const days = Math.round((Date.parse(dayKey(now)) - Date.parse(dayKey(d))) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `on ${d.toLocaleDateString("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" })}`;
  return `on ${d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}`;
}

/** Deterministic, specific lines from your own data. Never generic, never nagging. */
export function mascotLine(j: Journey, opts: { creatorFirstName?: string; totalMoments?: number; captures: number; neighborhood: string }) {
  const day = relDay(j.endedAt || j.startedAt);
  const heard = Object.values(j.outcomes).filter((o) => o === "heard").length;
  const own = opts.captures ? ` You left ${opts.captures} of your own.` : "";
  if (opts.creatorFirstName && opts.totalMoments) {
    if (!j.endedAt) return `You started ${opts.creatorFirstName}'s trail ${day}.${own}`;
    if (heard === 0) return `You walked ${opts.creatorFirstName}'s trail ${day} and kept your own pace.${own}`;
    return `You heard ${heard} of ${opts.creatorFirstName}'s ${opts.totalMoments} moments in ${opts.neighborhood} ${day}.${own}`;
  }
  const n = opts.captures;
  return `You left ${n} moment${n === 1 ? "" : "s"} in ${opts.neighborhood} ${day}.`;
}
