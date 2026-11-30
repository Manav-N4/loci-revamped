"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { alongOf, measure, pointAt, type Measured } from "./geo";
import type { LatLng, Moment } from "./types";

export const APPROACH_M = 80;
export const ARRIVE_M = 25;
const PACE = 1.4; // m/s, an unhurried walk

export type MState = "pending" | "approaching" | "arrived";
export type WalkEvent = { type: "approach" | "arrive"; idx: number } | { type: "complete" } | null;

type Core = { d: number; states: MState[]; playing: boolean; event: WalkEvent };

/** Simulated walker along a trail path. Triggers fire once, in order, along the path. */
export function useWalk(path: LatLng[] | null, moments: Moment[]) {
  const measured: Measured | null = useMemo(() => (path ? measure(path) : null), [path]);
  const alongs = useMemo(
    () => (measured ? moments.map((m) => alongOf(measured, [m.lng, m.lat])) : []),
    [measured, moments],
  );

  const [core, setCore] = useState<Core>({ d: 0, states: [], playing: false, event: null });
  const [speed, setSpeed] = useState(5);
  const coreRef = useRef(core);
  coreRef.current = core;

  useEffect(() => {
    setCore({ d: 0, states: moments.map(() => "pending"), playing: !!path, event: null });
  }, [path, moments]);

  /** Advance from d to nd, stopping at the first threshold crossed. */
  const advance = useCallback(
    (c: Core, nd: number): Core => {
      if (!measured) return c;
      const states = [...c.states];
      const next = states.findIndex((s) => s !== "arrived");
      if (next >= 0) {
        const a = alongs[next];
        if (states[next] === "pending" && nd >= a - APPROACH_M) {
          states[next] = "approaching";
          return { d: Math.max(c.d, Math.min(nd, a - APPROACH_M)), states, playing: false, event: { type: "approach", idx: next } };
        }
        if (nd >= a - ARRIVE_M) {
          states[next] = "arrived";
          return { d: Math.max(c.d, Math.min(nd, a - ARRIVE_M)), states, playing: false, event: { type: "arrive", idx: next } };
        }
        return { ...c, d: nd };
      }
      if (nd >= measured.total) return { ...c, d: measured.total, playing: false, event: { type: "complete" } };
      return { ...c, d: nd };
    },
    [measured, alongs],
  );

  useEffect(() => {
    if (!core.playing || !measured) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const c = coreRef.current;
      if (!c.playing) return;
      setCore(advance(c, c.d + PACE * speed * dt));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [core.playing, speed, measured, advance]);

  const skip = useCallback(() => {
    const c = coreRef.current;
    if (!measured) return;
    const next = c.states.findIndex((s) => s !== "arrived");
    const target = next < 0 ? measured.total : c.states[next] === "pending" ? alongs[next] - APPROACH_M : alongs[next] - ARRIVE_M;
    setCore(advance({ ...c, event: null }, Math.max(c.d, target)));
  }, [measured, alongs, advance]);

  const setPlaying = useCallback((p: boolean) => setCore((c) => ({ ...c, playing: p, event: p ? null : c.event })), []);

  const next = core.states.findIndex((s) => s !== "arrived");
  return {
    measured,
    alongs,
    d: core.d,
    pos: measured ? pointAt(measured, core.d) : null,
    states: core.states,
    playing: core.playing,
    event: core.event,
    speed,
    setSpeed,
    setPlaying,
    skip,
    nextIdx: next,
    toNext: next >= 0 ? Math.max(0, alongs[next] - core.d) : null,
  };
}
