import Link from "next/link";
import { notFound } from "next/navigation";
import InstantPhoto from "@/components/InstantPhoto";
import PlayButton from "@/components/PlayButton";
import ThreadSketch from "@/components/ThreadSketch";
import { keyStatus } from "@/lib/env";
import { fmtM } from "@/lib/geo";
import { relDay } from "@/lib/mascot";
import { toTrail, trailMoments } from "@/lib/queries";
import { readDB } from "@/lib/store";
import type { LatLng, Moment } from "@/lib/types";

export const dynamic = "force-dynamic";

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Revisiting view (plain): your thread as a timeline of heard, skipped and captured moments. */
export default async function JourneyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = readDB();
  const j = db.journeys.find((x) => x.id === id) ?? (db.pastThread?.id === id ? db.pastThread : undefined);
  if (!j) notFound();
  const rec = j.trailId ? db.trails.find((t) => t.id === j.trailId) : undefined;
  const trail = rec ? toTrail(db, rec) : null;
  const tms = rec ? trailMoments(db, rec) : [];
  const caps = db.moments.filter((m) => j.captureIds.includes(m.id));
  const sarvam = keyStatus().sarvam;

  type Item = { kind: "trail"; m: Moment; outcome: string } | { kind: "own"; m: Moment };
  const items: Item[] = [
    ...tms.map((m) => ({ kind: "trail" as const, m, outcome: j.outcomes[m.id] ?? "skipped" })),
    ...caps.map((m) => ({ kind: "own" as const, m })),
  ];
  // Seeded moments carry their creator's time, so order trail moments by trail order and
  // place your captures after the moment nearest to where you made them.
  const ordered: Item[] = [];
  const trailItems = items.filter((i) => i.kind === "trail");
  const own = items.filter((i) => i.kind === "own");
  const nearestIdx = (m: Moment) => {
    let best = -1, bd = Infinity;
    trailItems.forEach((t, i) => {
      const d = (t.m.lat - m.lat) ** 2 + (t.m.lng - m.lng) ** 2;
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  const byAfter = new Map<number, Item[]>();
  for (const o of own) {
    const k = nearestIdx(o.m);
    byAfter.set(k, [...(byAfter.get(k) ?? []), o]);
  }
  (byAfter.get(-1) ?? []).forEach((o) => ordered.push(o));
  trailItems.forEach((t, i) => {
    ordered.push(t);
    (byAfter.get(i) ?? []).forEach((o) => ordered.push(o));
  });

  const heard = Object.values(j.outcomes).filter((o) => o === "heard").length;
  const nodes = [
    ...tms.map((m) => ({ p: [m.lng, m.lat] as LatLng, tone: (j.outcomes[m.id] === "heard" ? "heard" : "skipped") as "heard" | "skipped" })),
    ...caps.map((m) => ({ p: [m.lng, m.lat] as LatLng, tone: "own" as const })),
  ];

  return (
    <div className="h-full overflow-y-auto px-5 pb-12 pt-5">
      <Link href="/" className="text-sm font-semibold tracking-[0.15em] text-thread">
        LOCI
      </Link>
      <div className="mt-3 rounded-2xl bg-[#fbf6ec] p-2">
        <ThreadSketch path={j.path} nodes={nodes} height={90} />
      </div>
      <h1 className="mt-4 text-xl font-semibold leading-snug">{trail ? `${trail.creator.name.split(" ")[0]}'s trail, your way` : "Your thread"}</h1>
      <p className="mt-1 text-xs text-ink-soft">
        {relDay(j.endedAt || j.startedAt).replace(/^on /, "")} · AECS Layout
        {j.distanceM ? ` · ${fmtM(j.distanceM)}` : ""}
        {trail ? ` · ${heard} heard · ${tms.length - heard} skipped` : ""}
        {caps.length ? ` · ${caps.length} of your own` : ""}
      </p>

      <ol className="relative mt-6 border-l-2 border-thread/60 pl-5">
        {ordered.map((it) => {
          const m = it.m;
          const skipped = it.kind === "trail" && it.outcome !== "heard";
          return (
            <li key={m.id} className={`relative mb-7 ${skipped ? "opacity-55" : ""}`}>
              <span
                className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 ${
                  it.kind === "own" ? "border-parchment bg-amber" : skipped ? "border-thread bg-parchment" : "border-thread bg-thread"
                }`}
              />
              <div className="text-[11px] uppercase tracking-wider text-ink-soft">
                {it.kind === "own" ? `You · ${time(m.at)}` : skipped ? "Skipped" : "Heard"}
              </div>
              <div className="font-semibold leading-snug">{m.placeName}</div>
              {it.kind === "trail" && m.story && <p className="mt-1 text-sm leading-relaxed">{m.story}</p>}
              {m.photoUrl && (
                <div className="mt-3">
                  <InstantPhoto src={m.photoUrl} width={150} tilt={it.kind === "own" ? -3 : 2} caption={it.kind === "own" ? time(m.at) : undefined} />
                </div>
              )}
              {it.kind === "own" && m.audioUrl && (
                <>
                  <audio controls src={m.audioUrl} className="mt-2 w-full" />
                  <p className="mt-1 text-xs text-ink-soft">{sarvam === "set" ? "Transcription available with key" : "Transcript · key not set"}</p>
                </>
              )}
              {it.kind === "trail" && (m.audioUrl || m.transcript) && <PlayButton m={m} />}
            </li>
          );
        })}
        {ordered.length === 0 && <li className="text-sm text-ink-soft">Nothing here yet.</li>}
      </ol>
    </div>
  );
}
