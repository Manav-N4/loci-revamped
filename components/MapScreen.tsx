"use client";
/* eslint-disable @next/next/no-img-element */
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CENTRE, fmtM, project, sliceTo, wobblePath } from "@/lib/geo";
import { chime, playMoment, stopAll } from "@/lib/sound";
import { useWalk } from "@/lib/useWalk";
import type { LatLng, Moment, Trace, Trail } from "@/lib/types";
import InstantPhoto from "./InstantPhoto";
import Mascot from "./Mascot";

export type TrailView = Trail & { moments: Moment[]; locked: boolean };

type View = { k: number; tx: number; ty: number };
type Outcome = "heard" | "skipped";
type Done = { journeyId: string | null; heard: number; skipped: number; total: number; distanceM: number; captures: number };

const kindLabel = (t: TrailView) =>
  t.kind === "friend" ? "Friend" : t.kind === "paid" ? "Creator" : t.creator.trusted ? "Trusted creator" : "Creator";

const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default function MapScreen({
  base,
  trails,
  traces,
  traceMoments,
  sarvam,
  initialTrailId,
}: {
  base: React.ReactNode;
  trails: TrailView[];
  traces: Trace[];
  traceMoments: Moment[];
  sarvam: "set" | "not set";
  initialTrailId?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 400, h: 800 });
  const [view, setView] = useState<View | null>(null);
  const [follow, setFollow] = useState(true);

  const [selected, setSelected] = useState<TrailView | null>(null);
  const [traceCard, setTraceCard] = useState<{ trace: Trace; moment?: Moment } | null>(null);
  const [walkTrail, setWalkTrail] = useState<TrailView | null>(null);
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [listening, setListening] = useState<{ m: Moment; narrated: boolean } | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [startedAt, setStartedAt] = useState("");

  const [captures, setCaptures] = useState<Moment[]>([]);
  const [captureCard, setCaptureCard] = useState<{ m: Moment; localUrl?: string } | null>(null);
  const [recording, setRecording] = useState<"idle" | "recording" | "saving">("idle");
  const [notice, setNotice] = useState<string | null>(null);
  const journeyRef = useRef<string | null>(null);

  const walkMoments = useMemo(() => walkTrail?.moments ?? [], [walkTrail]);
  const w = useWalk(walkTrail?.path ?? null, walkMoments);
  const you: LatLng = w.pos ?? CENTRE;

  // ---- viewport ---------------------------------------------------------------
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const centreOn = useCallback(
    (p: LatLng, k: number) => {
      const [x, y] = project(p);
      setView({ k, tx: size.w / 2 - x * k, ty: size.h * 0.42 - y * k });
    },
    [size],
  );

  useEffect(() => {
    if (view) return;
    const t = trails.find((x) => x.id === initialTrailId);
    centreOn(t ? t.path[0] : CENTRE, size.w / 520);
    if (t) setSelected(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  // Follow the walker.
  useEffect(() => {
    if (walkTrail && follow && w.pos && view) centreOn(w.pos, view.k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.d, follow, walkTrail]);

  // ---- pan / pinch / wheel ----------------------------------------------------
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; k: number; wx: number; wy: number } | null>(null);
  const moved = useRef(0);

  const local = (e: { clientX: number; clientY: number }) => {
    const r = boxRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const clampK = (k: number) => Math.min(5, Math.max(0.35, k));

  const onPointerDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, local(e));
    if (pointers.current.size === 1) moved.current = 0;
    if (pointers.current.size === 2 && view) {
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), k: view.k, wx: (mid.x - view.tx) / view.k, wy: (mid.y - view.ty) / view.k };
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !view) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 1) {
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      moved.current += Math.abs(dx) + Math.abs(dy);
      if (moved.current > 6) {
        setFollow(false);
        setView((v) => v && { ...v, tx: v.tx + dx, ty: v.ty + dy });
      }
    } else if (pointers.current.size === 2 && pinch.current) {
      moved.current += 10;
      setFollow(false);
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const k = clampK((pinch.current.k * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.dist);
      setView({ k, tx: mid.x - pinch.current.wx * k, ty: mid.y - pinch.current.wy * k });
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e);
      setView((v) => {
        if (!v) return v;
        const k = clampK(v.k * Math.exp(-e.deltaY * 0.0015));
        const wx = (p.x - v.tx) / v.k;
        const wy = (p.y - v.ty) / v.k;
        return { k, tx: p.x - wx * k, ty: p.y - wy * k };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);
  const tapped = () => moved.current <= 6;

  // ---- walking ---------------------------------------------------------------
  const startWalk = (t: TrailView) => {
    stopAll();
    setSelected(null);
    setTraceCard(null);
    setDone(null);
    setOutcomes({});
    setStartedAt(new Date().toISOString());
    journeyRef.current = null;
    setCaptures([]);
    setFollow(true);
    setWalkTrail(t);
    centreOn(t.path[0], size.w / 300);
  };

  const endWalk = () => {
    stopAll();
    setListening(null);
    setWalkTrail(null);
    setDone(null);
  };

  const listen = (m: Moment) => {
    setOutcomes((o) => ({ ...o, [m.id]: "heard" }));
    setListening({ m, narrated: false });
    playMoment(m, {
      onNarrated: () => setListening((l) => (l && l.m.id === m.id ? { ...l, narrated: true } : l)),
      onEnd: () => setListening((l) => (l?.m.id === m.id ? null : l)),
    });
  };

  // Triggers: chime on approach. Cards are driven by the walk event itself.
  useEffect(() => {
    if (w.event?.type === "approach") chime();
    if (w.event?.type === "complete" && walkTrail && !done) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.event]);

  async function finish() {
    if (!walkTrail || !w.measured) return;
    const all: Record<string, Outcome> = {};
    for (const m of walkTrail.moments) all[m.id] = outcomes[m.id] ?? "skipped";
    const body = {
      trailId: walkTrail.id,
      startedAt,
      endedAt: new Date().toISOString(),
      distanceM: w.measured.total,
      path: walkTrail.path,
      outcomes: all,
    };
    const heard = Object.values(all).filter((x) => x === "heard").length;
    const base = { heard, skipped: walkTrail.moments.length - heard, total: walkTrail.moments.length, distanceM: w.measured.total, captures: captures.length };
    setDone({ ...base, journeyId: null });
    try {
      const res = journeyRef.current
        ? await fetch(`/api/journeys/${journeyRef.current}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
        : await fetch("/api/journeys", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await res.json();
      journeyRef.current = j.id ?? journeyRef.current;
      setDone({ ...base, journeyId: j.id ?? null });
    } catch {
      setNotice("Couldn't save this walk. Your captures are still kept.");
    }
  }

  // ---- capture ----------------------------------------------------------------
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(kind: "photo" | "voice", blob: Blob, mime: string) {
    const fd = new FormData();
    fd.set("file", blob);
    fd.set("kind", kind);
    fd.set("mime", mime);
    fd.set("lat", String(you[1]));
    fd.set("lng", String(you[0]));
    if (journeyRef.current) fd.set("journeyId", journeyRef.current);
    if (walkTrail) fd.set("trailId", walkTrail.id);
    const res = await fetch("/api/moments", { method: "POST", body: fd });
    if (!res.ok) throw new Error("upload failed");
    const { moment, journeyId } = (await res.json()) as { moment: Moment; journeyId: string };
    journeyRef.current = journeyId;
    setCaptures((c) => [...c, moment]);
    return moment;
  }

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const localUrl = URL.createObjectURL(f);
    const temp: Moment = { id: "pending", threadId: "", lat: you[1], lng: you[0], at: new Date().toISOString(), kind: "photo" };
    setCaptureCard({ m: temp, localUrl });
    try {
      const m = await upload("photo", f, f.type || "image/jpeg");
      setCaptureCard((c) => (c?.m.id === "pending" ? { m, localUrl } : c));
    } catch {
      setCaptureCard(null);
      setNotice("That photo didn't save. Try once more.");
    }
  };

  // Long-press on the "you" dot to leave a voice note.
  const pressTimer = useRef<number | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setNotice("Voice notes need a secure connection (https or localhost).");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setNotice("Microphone is off. You can still leave a photo.");
      return;
    }
    if (!pressing.current) {
      stream.getTracks().forEach((t) => t.stop()); // released before permission came back
      return;
    }
    const rec = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    rec.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data);
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      recRef.current = null;
      const mime = rec.mimeType || chunks[0]?.type || "audio/webm";
      const blob = new Blob(chunks, { type: mime });
      if (blob.size < 800) {
        setRecording("idle");
        setNotice("Hold a little longer to leave a voice note.");
        return;
      }
      setRecording("saving");
      try {
        const m = await upload("voice", blob, mime);
        setCaptureCard({ m });
      } catch {
        setNotice("That voice note didn't save. Try once more.");
      }
      setRecording("idle");
    };
    recRef.current = rec;
    rec.start();
    setRecording("recording");
    try {
      navigator.vibrate?.(20);
    } catch {}
  };
  const pressing = useRef(false);
  const onYouDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    pressing.current = true;
    pressTimer.current = window.setTimeout(() => {
      pressTimer.current = null;
      void startRecording();
    }, 450);
    const up = () => {
      pressing.current = false;
      if (pressTimer.current !== null) {
        clearTimeout(pressTimer.current);
        pressTimer.current = null;
      }
      if (recRef.current?.state === "recording") recRef.current.stop();
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => () => stopAll(), []);

  // ---- render -----------------------------------------------------------------
  const k = view?.k ?? 1;
  // Trails that start at the same corner fan out so every face stays tappable.
  const markerDx = useMemo(() => {
    const out = new Map<string, number>();
    const groups: TrailView[][] = [];
    for (const t of trails) {
      const [x, y] = project(t.path[0]);
      const g = groups.find((g) => {
        const [gx, gy] = project(g[0].path[0]);
        return Math.hypot(gx - x, gy - y) < 25;
      });
      if (g) g.push(t);
      else groups.push([t]);
    }
    for (const g of groups) g.forEach((t, i) => out.set(t.id, (i - (g.length - 1) / 2) * 52));
    return out;
  }, [trails]);
  const traceMomentById = useMemo(() => new Map(traceMoments.map((m) => [m.id, m])), [traceMoments]);
  const walked = walkTrail && w.measured ? sliceTo(w.measured, w.d) : null;
  const [yx, yy] = project(you);
  const ev = w.event;
  const evMoment = ev && ev.type !== "complete" ? walkTrail?.moments[ev.idx] : undefined;
  const mascotState = ev && ev.type !== "complete" ? "found" : walkTrail && !w.playing ? "quiet" : "idle";
  const shownTrail = walkTrail ?? selected;

  return (
    <div className="absolute inset-0 select-none overflow-hidden">
      <div
        ref={boxRef}
        className="absolute inset-0 touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={() => {
          if (!tapped()) return;
          if (!walkTrail) setSelected(null);
          setTraceCard(null);
        }}
      >
        <svg width="100%" height="100%" className="block">
          {view && (
            <g transform={`translate(${view.tx},${view.ty}) scale(${k})`}>
              {base}

              {/* faint traces of other walkers */}
              <g>
                {traces.map((t) => {
                  const d = wobblePath(t.path, 0.8, t.id.length * 13 + t.path.length);
                  const end = project(t.path[t.path.length - 1]);
                  return (
                    <g
                      key={t.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!tapped() || walkTrail) return;
                        setSelected(null);
                        setTraceCard({ trace: t, moment: t.sampleMomentId ? traceMomentById.get(t.sampleMomentId) : undefined });
                      }}
                      className="cursor-pointer"
                    >
                      <path d={d} fill="none" stroke="transparent" strokeWidth={14 / k} />
                      <path
                        d={d}
                        fill="none"
                        stroke="#c8643b"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                        strokeDasharray="1 5"
                        opacity={traceCard?.trace.id === t.id ? 0.8 : 0.32}
                      />
                      {t.sampleMomentId && <circle cx={end[0]} cy={end[1]} r={2.6} fill="#d98e3a" opacity={0.6} />}
                    </g>
                  );
                })}
              </g>

              {/* other people's trails */}
              {trails.map((t) => {
                const active = shownTrail?.id === t.id;
                if (walkTrail && !active) return null;
                return (
                  <path
                    key={t.id}
                    d={wobblePath(t.path, 1.4, 11 + t.path.length)}
                    fill="none"
                    stroke="#c8643b"
                    strokeWidth={active ? 3.2 : 2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={t.locked ? "6 6" : undefined}
                    opacity={active ? (walkTrail ? 0.35 : 0.7) : 0.3}
                  />
                );
              })}

              {/* your thread, drawn behind you */}
              {walked && walked.length > 1 && (
                <path
                  d={wobblePath(walked, 1.2, 5)}
                  fill="none"
                  stroke="#c8643b"
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#hand)"
                />
              )}

              {/* moment nodes of the trail in focus */}
              {shownTrail &&
                shownTrail.moments.map((m, i) => {
                  const [x, y] = project([m.lng, m.lat]);
                  const st = walkTrail ? w.states[i] : "pending";
                  const out = outcomes[m.id];
                  const arrived = st === "arrived";
                  return (
                    <g key={m.id} transform={`translate(${x},${y}) scale(${1 / k})`} opacity={out === "skipped" && arrived ? 0.55 : 1}>
                      {arrived && (
                        <motion.circle
                          r={10}
                          fill="none"
                          stroke="#d98e3a"
                          strokeWidth={3}
                          initial={{ scale: 1, opacity: 0.8 }}
                          animate={{ scale: 3.2, opacity: 0 }}
                          transition={{ duration: 1.4, ease: "easeOut" }}
                        />
                      )}
                      {st === "approaching" && (
                        <motion.circle r={12} fill="#d98e3a" animate={{ opacity: [0.15, 0.45, 0.15], scale: [1, 1.35, 1] }} transition={{ duration: 1.4, repeat: Infinity }} />
                      )}
                      <motion.circle
                        r={arrived ? 8 : 6.5}
                        fill={arrived ? "#c8643b" : "#f8efe0"}
                        stroke="#c8643b"
                        strokeWidth={2.5}
                        animate={arrived ? { scale: [1, 1.5, 1] } : { scale: 1 }}
                        transition={{ duration: 0.7 }}
                      />
                      {arrived && out === "heard" && <circle r={2.4} fill="#f8efe0" />}
                    </g>
                  );
                })}

              {/* your captures on your thread */}
              {captures.map((m) => {
                const [x, y] = project([m.lng, m.lat]);
                return (
                  <g
                    key={m.id}
                    transform={`translate(${x},${y}) scale(${1 / k})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (tapped()) setCaptureCard({ m });
                    }}
                    className="cursor-pointer"
                  >
                    <motion.g initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
                      <circle r={7.5} fill="#d98e3a" stroke="#f8efe0" strokeWidth={2.5} />
                      {m.kind === "voice" ? (
                        <path d="M-2.5 -2 v4 M0 -3.5 v7 M2.5 -2 v4" stroke="#f8efe0" strokeWidth={1.4} strokeLinecap="round" />
                      ) : (
                        <rect x={-2.8} y={-2.8} width={5.6} height={5.6} rx={1} fill="#f8efe0" />
                      )}
                    </motion.g>
                  </g>
                );
              })}

              {/* pfp markers at trail origins */}
              {!walkTrail &&
                trails.map((t) => {
                  const [x, y] = project(t.path[0]);
                  const r = t.kind === "friend" ? 21 : 17;
                  const lifted = selected?.id === t.id;
                  return (
                    <g
                      key={t.id}
                      transform={`translate(${x},${y}) scale(${1 / k})`}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!tapped()) return;
                        setTraceCard(null);
                        setSelected(t);
                      }}
                    >
                      <motion.g initial={false} animate={{ x: markerDx.get(t.id) ?? 0, y: lifted ? -14 : -4, scale: lifted ? 1.12 : 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}>
                        <ellipse cx={0} cy={r + 8} rx={r * 0.7} ry={3} fill="#3b2f25" opacity={0.18} />
                        <clipPath id={`pfp-${t.id}`}>
                          <circle r={r} />
                        </clipPath>
                        <circle r={r + 3} fill={t.kind === "friend" ? "#c8643b" : "#f8efe0"} stroke={t.kind === "friend" ? "none" : "#7a6a58"} strokeWidth={1.5} />
                        <image href={t.creator.pfpUrl} x={-r} y={-r} width={r * 2} height={r * 2} clipPath={`url(#pfp-${t.id})`} />
                        {t.kind === "creator" && t.creator.trusted && (
                          <g transform={`translate(${r * 0.75},${-r * 0.75})`}>
                            <circle r={7} fill="#d98e3a" stroke="#f8efe0" strokeWidth={1.5} />
                            <path d="M-3 0 l2 2 l4 -4" stroke="#fff" strokeWidth={1.6} fill="none" strokeLinecap="round" />
                          </g>
                        )}
                        {t.locked && (
                          <g transform={`translate(${r * 0.75},${-r * 0.75})`}>
                            <circle r={7} fill="#3b2f25" />
                            <rect x={-2.8} y={-1} width={5.6} height={4.4} rx={0.8} fill="#f8efe0" />
                            <path d="M-1.8 -1 v-1.4 a1.8 1.8 0 0 1 3.6 0 v1.4" stroke="#f8efe0" strokeWidth={1.1} fill="none" />
                          </g>
                        )}
                        {t.kind === "friend" && (
                          <g transform={`translate(0,${r + 2})`}>
                            <rect x={-19} y={-6} width={38} height={12} rx={6} fill="#c8643b" />
                            <text textAnchor="middle" y={3} fontSize={8} fill="#fff" fontWeight={600}>
                              friend
                            </text>
                          </g>
                        )}
                      </motion.g>
                    </g>
                  );
                })}

              {/* you */}
              <g transform={`translate(${yx},${yy}) scale(${1 / k})`}>
                {recording === "recording" && (
                  <motion.circle r={22} fill="none" stroke="#c8643b" strokeWidth={3} animate={{ scale: [1, 1.25, 1], opacity: [0.9, 0.5, 0.9] }} transition={{ duration: 1, repeat: Infinity }} />
                )}
                <circle r={16} fill="#c8643b" opacity={0.15} />
                <circle
                  r={9}
                  fill="#3b2f25"
                  stroke="#f8efe0"
                  strokeWidth={3}
                  onPointerDown={onYouDown}
                  onClick={(e) => e.stopPropagation()}
                  onContextMenu={(e) => e.preventDefault()}
                  className="cursor-pointer"
                  style={{ touchAction: "none" }}
                />
                <circle r={26} fill="transparent" onPointerDown={onYouDown} onClick={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()} />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* ---- top bar ---- */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-4">
        <Link href="/" className="pointer-events-auto rounded-full bg-parchment/90 px-3 py-1.5 text-sm font-semibold tracking-[0.15em] text-thread shadow-sm backdrop-blur">
          LOCI
        </Link>
        <span className="rounded-full bg-parchment/90 px-3 py-1 text-[11px] text-ink-soft shadow-sm backdrop-blur">Walking from anywhere</span>
        {walkTrail ? (
          <button onClick={endWalk} className="pointer-events-auto rounded-full bg-parchment/90 px-3 py-1.5 text-xs text-ink-soft shadow-sm">
            End
          </button>
        ) : (
          <span className="w-10" />
        )}
      </div>

      {listening && (
        <div className="absolute inset-x-4 top-16 flex items-center gap-3 rounded-2xl bg-ink/90 px-4 py-2.5 text-sm text-parchment shadow-lg">
          <Bars />
          <span className="flex-1 truncate">{listening.m.placeName}</span>
          {listening.narrated && <span className="rounded-full bg-parchment/20 px-2 py-0.5 text-[10px] uppercase tracking-wider">narrated</span>}
          <button
            onClick={() => {
              stopAll();
              setListening(null);
            }}
            className="text-xs text-parchment/80"
          >
            Stop
          </button>
        </div>
      )}

      {recording !== "idle" && (
        <div className="absolute inset-x-0 top-16 mx-auto w-fit rounded-full bg-thread px-4 py-1.5 text-xs text-white shadow">
          {recording === "recording" ? "Recording · release to leave it here" : "Leaving your note…"}
        </div>
      )}

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-6 top-28 rounded-xl bg-parchment px-4 py-2 text-center text-xs text-ink-soft shadow"
          >
            {notice}
          </motion.div>
        )}
      </AnimatePresence>

      {/* mascot at the edge */}
      <motion.div
        className="pointer-events-none absolute left-2"
        style={{ bottom: walkTrail ? 150 : 24 }}
        animate={{ y: mascotState === "found" ? 0 : 26, opacity: walkTrail ? 1 : 0.9 }}
        transition={{ type: "spring", stiffness: 200, damping: 16 }}
      >
        <Mascot state={mascotState} size={58} />
      </motion.div>

      {/* capture button */}
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto} />
      <button
        onClick={() => fileRef.current?.click()}
        aria-label="Take an instant"
        className="absolute right-4 grid h-12 w-12 place-items-center rounded-full bg-parchment text-ink shadow-[0_6px_16px_-6px_rgba(59,47,37,0.5)]"
        style={{ bottom: walkTrail ? 160 : 28 }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="6" width="18" height="14" rx="3" />
          <circle cx="12" cy="13" r="3.6" />
          <path d="M8 6l1.5-2h5L16 6" />
        </svg>
      </button>
      {!walkTrail && !selected && !traceCard && (
        <p className="pointer-events-none absolute inset-x-0 bottom-8 text-center text-xs text-ink-soft">
          Tap a face to see their trail
        </p>
      )}

      {/* ---- walk HUD ---- */}
      {walkTrail && !done && (
        <div className="absolute inset-x-3 bottom-3 rounded-3xl bg-parchment/95 p-4 shadow-[0_-4px_24px_-10px_rgba(59,47,37,0.35)] backdrop-blur">
          <div className="mb-3 flex items-center gap-2">
            <img src={walkTrail.creator.pfpUrl} alt="" className="h-7 w-7 rounded-full" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{walkTrail.title}</div>
              <div className="text-[11px] text-ink-soft">
                {w.toNext !== null ? `next moment · ~${fmtM(w.toNext)}` : "last stretch"}
              </div>
            </div>
            {!follow && (
              <button onClick={() => setFollow(true)} className="rounded-full border border-ink/15 px-2.5 py-1 text-[11px] text-ink-soft">
                Recentre
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => w.setPlaying(!w.playing)}
              disabled={!!ev}
              aria-label={w.playing ? "Pause" : "Walk"}
              className="grid h-10 w-10 place-items-center rounded-full bg-thread text-white disabled:opacity-40"
            >
              {w.playing ? (
                <svg width="14" height="14" viewBox="0 0 14 14"><rect x="2" y="1" width="3.5" height="12" rx="1" fill="currentColor" /><rect x="8.5" y="1" width="3.5" height="12" rx="1" fill="currentColor" /></svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z" fill="currentColor" /></svg>
              )}
            </button>
            <div className="flex rounded-full bg-parchment-deep p-0.5 text-xs">
              {[1, 5, 20].map((s) => (
                <button key={s} onClick={() => w.setSpeed(s)} className={`rounded-full px-2.5 py-1.5 ${w.speed === s ? "bg-parchment font-semibold text-thread shadow-sm" : "text-ink-soft"}`}>
                  {s}x
                </button>
              ))}
            </div>
            <button onClick={w.skip} className="ml-auto rounded-full border border-thread/40 px-3 py-2 text-xs text-thread">
              Skip to next moment
            </button>
          </div>
        </div>
      )}

      {/* ---- approaching ---- */}
      <AnimatePresence>
        {walkTrail && ev?.type === "approach" && evMoment && (
          <Sheet key={`ap-${evMoment.id}`}>
            <p className="text-[15px] leading-snug">
              <span className="font-semibold">{walkTrail.creator.name.split(" ")[0]}</span> left a voice note just ahead
            </p>
            <p className="mt-1 text-xs text-ink-soft">{evMoment.placeName} · ~{fmtM(Math.max(0, w.toNext ?? 0))}</p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  listen(evMoment);
                  w.setPlaying(true);
                }}
                className="flex-1 rounded-full bg-thread py-2.5 text-sm font-semibold text-white"
              >
                Listen
              </button>
              <button
                onClick={() => {
                  setOutcomes((o) => (o[evMoment.id] ? o : { ...o, [evMoment.id]: "skipped" }));
                  w.setPlaying(true);
                }}
                className="flex-1 rounded-full border border-ink/20 py-2.5 text-sm text-ink"
              >
                Keep walking
              </button>
            </div>
          </Sheet>
        )}

        {/* ---- arrived ---- */}
        {walkTrail && ev?.type === "arrive" && evMoment && (
          <Sheet key={`ar-${evMoment.id}`}>
            <div className="flex gap-4">
              {evMoment.photoUrl && <InstantPhoto src={evMoment.photoUrl} tilt={-4} width={130} caption={timeLabel(evMoment.at)} />}
              <div className="min-w-0 flex-1 pt-1">
                <div className="text-[11px] uppercase tracking-wider text-ink-soft">You found</div>
                <div className="font-semibold leading-snug">{evMoment.placeName}</div>
                <p className="mt-2 text-sm leading-relaxed text-ink">{evMoment.story}</p>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={() => listen(evMoment)} className="flex-1 rounded-full border border-thread/50 py-2.5 text-sm text-thread">
                {outcomes[evMoment.id] === "heard" ? "Hear it again" : "Listen"}
              </button>
              <button onClick={() => w.setPlaying(true)} className="flex-1 rounded-full bg-thread py-2.5 text-sm font-semibold text-white">
                Keep walking
              </button>
            </div>
          </Sheet>
        )}

        {/* ---- completion ---- */}
        {walkTrail && done && (
          <Sheet key="done">
            <div className="flex items-start gap-3">
              <Mascot state="found" size={52} />
              <div>
                <p className="text-[17px] font-semibold leading-snug">You walked {walkTrail.creator.name.split(" ")[0]}&apos;s trail.</p>
                <p className="mt-1 text-sm text-ink-soft">
                  {done.total} moments · {done.heard} heard · {done.skipped} skipped · {fmtM(done.distanceM)}
                  {done.captures ? ` · ${done.captures} of your own` : ""}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-ink-soft">{done.journeyId ? "Saved as your thread." : "Saving your thread…"}</p>
            <div className="mt-4 flex gap-2">
              {done.journeyId && (
                <Link href={`/journey/${done.journeyId}`} className="flex-1 rounded-full bg-thread py-2.5 text-center text-sm font-semibold text-white">
                  See your thread
                </Link>
              )}
              <Link href="/" className="flex-1 rounded-full border border-ink/20 py-2.5 text-center text-sm">
                Home
              </Link>
            </div>
          </Sheet>
        )}

        {/* ---- hook card ---- */}
        {!walkTrail && selected && <HookCard key={selected.id} t={selected} onWalk={() => startWalk(selected)} onClose={() => setSelected(null)} />}

        {/* ---- trace sample ---- */}
        {!walkTrail && traceCard && (
          <Sheet key={traceCard.trace.id} onClose={() => setTraceCard(null)}>
            {traceCard.moment ? (
              <div className="flex gap-4">
                {traceCard.moment.photoUrl && <InstantPhoto src={traceCard.moment.photoUrl} tilt={3} width={120} />}
                <div className="min-w-0 flex-1 pt-1">
                  <div className="text-[11px] uppercase tracking-wider text-ink-soft">Someone noticed</div>
                  <div className="font-semibold leading-snug">{traceCard.moment.placeName}</div>
                  <p className="mt-2 text-sm leading-relaxed">{traceCard.moment.story}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink-soft">Someone walked this way recently and kept it to themselves.</p>
            )}
          </Sheet>
        )}

        {/* ---- your capture ---- */}
        {captureCard && (
          <Sheet key={`cap-${captureCard.m.id}`} onClose={() => setCaptureCard(null)}>
            {captureCard.m.kind === "photo" ? (
              <div className="flex items-center gap-4">
                <InstantPhoto src={captureCard.localUrl ?? captureCard.m.photoUrl!} tilt={-5} width={150} caption={timeLabel(captureCard.m.at)} sub={captureCard.m.placeName} />
                <p className="text-sm text-ink-soft">{captureCard.m.id === "pending" ? "Developing…" : "Left on your thread."}</p>
              </div>
            ) : (
              <div>
                <div className="text-[11px] uppercase tracking-wider text-ink-soft">Your voice note</div>
                <div className="font-semibold">{captureCard.m.placeName}</div>
                <audio controls src={captureCard.m.audioUrl} className="mt-3 w-full" />
                <p className="mt-2 text-xs text-ink-soft">{sarvam === "set" ? "Transcription available with key" : "Transcript · key not set"}</p>
              </div>
            )}
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}

function Sheet({ children, onClose }: { children: React.ReactNode; onClose?: () => void }) {
  return (
    <motion.div
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0, pointerEvents: "none", transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
      className="absolute inset-x-3 bottom-3 z-10 rounded-3xl bg-parchment p-5 shadow-[0_-6px_30px_-12px_rgba(59,47,37,0.45)]"
    >
      {onClose && (
        <button onClick={onClose} aria-label="Close" className="absolute right-4 top-3 text-lg leading-none text-ink-soft">
          ×
        </button>
      )}
      {children}
    </motion.div>
  );
}

function HookCard({ t, onWalk, onClose }: { t: TrailView; onWalk: () => void; onClose: () => void }) {
  return (
    <Sheet onClose={onClose}>
      <div className="flex items-center gap-3">
        <img src={t.creator.pfpUrl} alt="" className={`rounded-full ${t.kind === "friend" ? "h-14 w-14 ring-[3px] ring-thread" : "h-11 w-11 ring-1 ring-ink/20"}`} />
        <div className="min-w-0">
          <div className="font-semibold">{t.creator.name}</div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-soft">
            <span className={`rounded-full px-2 py-0.5 ${t.kind === "friend" ? "bg-thread text-white" : "bg-parchment-deep"}`}>{kindLabel(t)}</span>
            <span>{t.journeysCreated} journeys</span>
          </div>
        </div>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed">{t.hook}</p>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
        <span>{t.audioLanguage}</span>
        <span>· {t.durationMin} min</span>
        <span>· {t.moments.length} moments</span>
        <span className={t.locked ? "" : "text-thread"}>· {t.locked ? `₹${t.priceInr}` : "Free"}</span>
      </div>
      {t.locked ? (
        <div className="mt-4 flex items-center gap-3 rounded-full bg-ink/5 px-4 py-2.5 text-sm text-ink-soft">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="3" y="7" width="10" height="7" rx="1.5" />
            <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
          </svg>
          <span className="flex-1">The rest is locked · ₹{t.priceInr}</span>
          <span className="text-[11px]">payments in the full build</span>
        </div>
      ) : (
        <button onClick={onWalk} className="mt-4 w-full rounded-full bg-thread py-3 text-sm font-semibold text-white">
          Walk this trail
        </button>
      )}
    </Sheet>
  );
}

function Bars() {
  return (
    <span className="flex h-4 items-end gap-[3px]">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="w-[3px] rounded-full bg-parchment" animate={{ height: [4, 14, 6, 12, 4] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }} />
      ))}
    </span>
  );
}
