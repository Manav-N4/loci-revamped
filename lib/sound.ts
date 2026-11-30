"use client";
import type { Moment } from "./types";

let ctx: AudioContext | null = null;

/** A soft two-note chime, synthesized. No asset. */
export function chime() {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    [659.25, 987.77].forEach((f, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t = now + i * 0.16;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + 1.2);
    });
  } catch {
    /* audio unavailable: stay quiet */
  }
  try {
    navigator.vibrate?.([30, 60, 30]);
  } catch {
    /* not supported */
  }
}

export type Playback = { narrated: boolean; stop: () => void };

let current: { stop: () => void } | null = null;

export function stopAll() {
  current?.stop();
  current = null;
  try {
    window.speechSynthesis?.cancel();
  } catch {}
}

/**
 * Play a moment's voice note. If the file is missing, read the transcript with
 * speechSynthesis and report it as narrated so the UI can say so honestly.
 */
export function playMoment(m: Moment, cb: { onNarrated?: () => void; onEnd?: () => void } = {}) {
  stopAll();
  const narrate = () => {
    if (!m.transcript || !("speechSynthesis" in window)) {
      cb.onEnd?.();
      return;
    }
    cb.onNarrated?.();
    const u = new SpeechSynthesisUtterance(m.transcript);
    u.lang = m.audioLang || "en-IN";
    const v = speechSynthesis.getVoices().find((x) => x.lang.replace("_", "-") === u.lang);
    if (v) u.voice = v;
    u.rate = 0.95;
    u.onend = () => cb.onEnd?.();
    speechSynthesis.speak(u);
    current = { stop: () => speechSynthesis.cancel() };
  };
  if (!m.audioUrl) return narrate();
  const a = new Audio(m.audioUrl);
  let fellBack = false;
  a.onerror = () => {
    if (fellBack) return;
    fellBack = true;
    narrate();
  };
  a.onended = () => cb.onEnd?.();
  a.play().catch(() => {
    if (!fellBack && a.error) {
      fellBack = true;
      narrate();
    }
  });
  current = {
    stop: () => {
      fellBack = true;
      a.onerror = null;
      a.onended = null;
      a.pause();
    },
  };
}
