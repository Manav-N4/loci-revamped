import fs from "node:fs";
import path from "node:path";
import { CAPTURE_PREFIX, updateDB, uploadsDir } from "@/lib/store";
import { newJourneyId } from "@/lib/journeys";
import { nearestStreetName } from "@/lib/area";
import type { Moment } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_BYTES = 15 * 1024 * 1024;

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/gif": "gif",
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/aac": "aac",
};

/** Your capture: an instant photo or a voice note at the current (simulated) position. */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const kind = form?.get("kind");
  const lat = Number(form?.get("lat"));
  const lng = Number(form?.get("lng"));
  if (!form || !(file instanceof Blob) || (kind !== "photo" && kind !== "voice") || !isFinite(lat) || !isFinite(lng)) {
    return Response.json({ error: "bad capture" }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_BYTES) return Response.json({ error: "file size" }, { status: 413 });

  // Keep the real MIME type the browser recorded (e.g. audio/webm;codecs=opus or audio/mp4).
  const mime = String(form.get("mime") || file.type || (kind === "voice" ? "audio/webm" : "image/jpeg"));
  const base = mime.split(";")[0].trim().toLowerCase();
  if (!base.startsWith(kind === "photo" ? "image/" : "audio/")) return Response.json({ error: "type" }, { status: 415 });

  const id = `${CAPTURE_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const name = `${id}.${EXT[base] ?? "bin"}`;
  fs.mkdirSync(uploadsDir(), { recursive: true });
  fs.writeFileSync(path.join(uploadsDir(), name), Buffer.from(await file.arrayBuffer()));

  const journeyIdIn = form.get("journeyId");
  const trailId = form.get("trailId");
  const street = nearestStreetName([lng, lat]);
  const url = `/api/media/${name}`;

  const out = await updateDB((db) => {
    let j = typeof journeyIdIn === "string" ? db.journeys.find((x) => x.id === journeyIdIn) : undefined;
    if (!j) {
      j = {
        id: newJourneyId(),
        trailId: typeof trailId === "string" && trailId ? trailId : undefined,
        startedAt: new Date().toISOString(),
        distanceM: 0,
        path: [],
        outcomes: {},
        captureIds: [],
      };
      db.journeys.push(j);
    }
    const m: Moment = {
      id,
      threadId: j.id,
      lat,
      lng,
      at: new Date().toISOString(),
      placeName: street ? `near ${street}` : "AECS Layout",
      kind,
      ...(kind === "photo" ? { photoUrl: url } : { audioUrl: url, audioMime: mime }),
    };
    db.moments.push(m);
    j.captureIds.push(id);
    return { moment: m, journeyId: j.id };
  });
  return Response.json(out);
}
