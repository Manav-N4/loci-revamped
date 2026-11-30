import Link from "next/link";
import InstantPhoto from "@/components/InstantPhoto";
import Mascot from "@/components/Mascot";
import SuggestionCard from "@/components/SuggestionCard";
import ThreadSketch from "@/components/ThreadSketch";
import { mascotLine, relDay } from "@/lib/mascot";
import { homeData } from "@/lib/queries";
import type { LatLng } from "@/lib/types";

export const dynamic = "force-dynamic";

export default function Home() {
  const h = homeData();
  const j = h.lastThread;
  const trail = h.lastThreadTrail;
  const photo = h.lastCaptures.find((m) => m.photoUrl) ?? h.lastTrailMoments.find((m) => m.photoUrl && j?.outcomes[m.id] === "heard");
  const nodes = j
    ? [
        ...h.lastTrailMoments.map((m) => ({ p: [m.lng, m.lat] as LatLng, tone: (j.outcomes[m.id] === "heard" ? "heard" : "skipped") as "heard" | "skipped" })),
        ...h.lastCaptures.map((m) => ({ p: [m.lng, m.lat] as LatLng, tone: "own" as const })),
      ]
    : [];

  return (
    <div className="h-full overflow-y-auto px-5 pb-10 pt-6">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold tracking-[0.2em] text-thread">LOCI</h1>
        <span className="text-xs text-ink-soft">AECS Layout · Brookefield</span>
      </header>

      {/* Zone 1 · your last thread */}
      <section className="mt-6">
        {j ? (
          <Link href={`/journey/${j.id}`} className="block rounded-3xl bg-[#fbf6ec] p-4 shadow-[0_8px_24px_-14px_rgba(59,47,37,0.5)]">
            <div className="text-[11px] uppercase tracking-wider text-ink-soft">Your last thread</div>
            <div className="relative mt-2">
              <ThreadSketch path={j.path} nodes={nodes} height={130} />
              {photo?.photoUrl && (
                <div className="absolute -right-1 -top-2">
                  <InstantPhoto src={photo.photoUrl} width={84} tilt={6} />
                </div>
              )}
            </div>
            <div className="mt-2 text-[15px] font-semibold">{trail ? trail.title : h.lastCaptures[0]?.placeName ?? "AECS Layout"}</div>
            <div className="text-xs text-ink-soft">{relDay(j.endedAt || j.startedAt).replace(/^on /, "")}</div>
            <div className="mt-3 flex items-end gap-2">
              <Mascot state="idle" size={44} />
              <p className="mb-1 flex-1 rounded-2xl rounded-bl-sm bg-parchment-deep px-3 py-2 text-[13px] leading-snug">
                {mascotLine(j, {
                  creatorFirstName: trail?.creator.name.split(" ")[0],
                  totalMoments: h.lastTrailMoments.length,
                  captures: h.lastCaptures.length,
                  neighborhood: h.neighborhood,
                })}
              </p>
            </div>
          </Link>
        ) : (
          <div className="flex items-end gap-3 rounded-3xl bg-[#fbf6ec] p-5 shadow-[0_8px_24px_-14px_rgba(59,47,37,0.5)]">
            <Mascot state="idle" size={56} />
            <div className="pb-1">
              <p className="text-[15px] font-semibold leading-snug">Your first trail starts whenever you&apos;re ready.</p>
              <p className="mt-1 text-xs text-ink-soft">What you hear and what you leave becomes your thread.</p>
            </div>
          </div>
        )}
      </section>

      {/* Zone 2 · one suggestion */}
      {h.suggestion && (
        <section className="mt-8">
          <div className="mb-2 text-[11px] uppercase tracking-wider text-ink-soft">One for you</div>
          <SuggestionCard first={h.suggestion} more={h.more} />
        </section>
      )}

      {/* Zone 3 · explore */}
      <section className="mt-8">
        <Link
          href="/map"
          className="flex items-center justify-between rounded-full bg-thread px-5 py-4 text-white shadow-[0_10px_24px_-12px_rgba(200,100,59,0.8)]"
        >
          <span>
            <span className="block text-[15px] font-semibold">Explore around you</span>
            <span className="text-xs text-white/80">AECS Layout</span>
          </span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
        <p className="mt-3 text-center text-[11px] text-ink-soft">Walking from anywhere · real-time location in the full build</p>
      </section>
    </div>
  );
}
