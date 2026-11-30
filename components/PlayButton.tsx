"use client";
import { useEffect, useState } from "react";
import { playMoment, stopAll } from "@/lib/sound";
import type { Moment } from "@/lib/types";

/** Replay a moment's voice note; falls back to narration and says so. */
export default function PlayButton({ m }: { m: Moment }) {
  const [state, setState] = useState<"idle" | "playing">("idle");
  const [narrated, setNarrated] = useState(false);
  useEffect(() => () => stopAll(), []);
  return (
    <button
      onClick={() => {
        if (state === "playing") {
          stopAll();
          setState("idle");
          return;
        }
        setState("playing");
        playMoment(m, { onNarrated: () => setNarrated(true), onEnd: () => setState("idle") });
      }}
      className="mt-2 inline-flex items-center gap-2 rounded-full border border-thread/40 px-3 py-1 text-xs text-thread"
    >
      {state === "playing" ? "Stop" : "Listen"}
      {narrated && <span className="rounded-full bg-thread/10 px-1.5 text-[9px] uppercase tracking-wider">narrated</span>}
    </button>
  );
}
