import "server-only";
import { readDB } from "./store";
import type { DB, Journey, Moment, Trail, TrailRecord } from "./types";

const KIND_RANK = (t: TrailRecord, db: DB) => {
  const p = db.people.find((x) => x.id === t.creatorId);
  if (t.kind === "friend") return 0;
  if (t.kind === "creator" && p?.trusted) return 1;
  if (t.kind === "creator") return 2;
  return 3; // paid comes last as a suggestion
};

export function toTrail(db: DB, t: TrailRecord): Trail {
  const { creatorId, ...rest } = t;
  const creator = db.people.find((p) => p.id === creatorId)!;
  return { ...rest, creator };
}

/** Moments a viewer may see. Paid trails reveal only place + location, no story/audio. */
export function trailMoments(db: DB, t: TrailRecord): Moment[] {
  const ms = t.momentIds.map((id) => db.moments.find((m) => m.id === id)!).filter(Boolean);
  if (t.kind !== "paid") return ms;
  return ms.map(({ id, threadId, lat, lng, at, placeName, photoUrl }) => ({ id, threadId, lat, lng, at, placeName, photoUrl }));
}

export function listTrails() {
  const db = readDB();
  return db.trails.map((t) => ({ ...toTrail(db, t), moments: trailMoments(db, t), locked: t.kind === "paid" }));
}

export function getTrail(id: string) {
  const db = readDB();
  const t = db.trails.find((x) => x.id === id);
  if (!t) return null;
  return { ...toTrail(db, t), moments: trailMoments(db, t), locked: t.kind === "paid" };
}

export function latestJourney(db: DB): Journey | null {
  const mine = [...db.journeys].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  if (mine[0]) return mine[0];
  return db.demoPastThread && db.pastThread ? db.pastThread : null;
}

export function homeData() {
  const db = readDB();
  const walked = new Set(db.journeys.filter((j) => j.endedAt).map((j) => j.trailId).filter(Boolean));
  const ranked = db.trails
    .filter((t) => !walked.has(t.id))
    .sort((a, b) => KIND_RANK(a, db) - KIND_RANK(b, db) || b.journeysCreated - a.journeysCreated);
  const [first, ...more] = ranked.map((t) => toTrail(db, t));
  const last = latestJourney(db);
  return {
    neighborhood: "AECS Layout",
    lastThread: last,
    lastCaptures: last ? db.moments.filter((m) => last.captureIds.includes(m.id)) : [],
    lastTrailMoments: last?.trailId
      ? trailMoments(db, db.trails.find((t) => t.id === last.trailId)!)
      : [],
    lastThreadTrail: last?.trailId ? toTrail(db, db.trails.find((t) => t.id === last.trailId)!) : null,
    suggestion: first ?? null,
    more: more.slice(0, 3),
  };
}
