"use client";
/* eslint-disable @next/next/no-img-element */
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import type { Trail } from "@/lib/types";

const label = (t: Trail) =>
  t.kind === "friend" ? "Friend" : t.creator.trusted ? "Trusted creator" : "Creator";

function Card({ t, compact }: { t: Trail; compact?: boolean }) {
  return (
    <Link
      href={`/map?trail=${t.id}`}
      className="block rounded-3xl bg-[#fbf6ec] p-4 shadow-[0_8px_24px_-14px_rgba(59,47,37,0.5)] transition active:scale-[0.99]"
    >
      <div className="flex items-center gap-3">
        <img src={t.creator.pfpUrl} alt="" className={`rounded-full ${t.kind === "friend" ? "h-11 w-11 ring-[3px] ring-thread" : "h-10 w-10 ring-1 ring-ink/15"}`} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold">{t.title}</div>
          <div className="text-[11px] text-ink-soft">
            {t.creator.name} · {label(t)} · {t.journeysCreated} journeys
          </div>
        </div>
      </div>
      {!compact && <p className="mt-3 text-sm leading-relaxed">{t.hook}</p>}
      <div className="mt-2 text-xs text-ink-soft">
        {t.audioLanguage} · {t.durationMin} min ·{" "}
        {t.priceInr ? <span>₹{t.priceInr}</span> : <span className="text-thread">Free</span>}
      </div>
    </Link>
  );
}

export default function SuggestionCard({ first, more }: { first: Trail; more: Trail[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Card t={first} />
      {more.length > 0 && !open && (
        <button onClick={() => setOpen(true)} className="mt-3 w-full text-center text-sm text-ink-soft underline decoration-ink/20 underline-offset-4">
          Something different?
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 space-y-3 overflow-hidden">
            {more.map((t) => (
              <Card key={t.id} t={t} compact />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
