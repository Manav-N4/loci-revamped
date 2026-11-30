import { readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Faint traces + their sample moments, for the map layer. */
export function GET() {
  const db = readDB();
  const samples = new Set(db.traces.map((t) => t.sampleMomentId).filter(Boolean));
  return Response.json({
    traces: db.traces,
    traceMoments: db.moments.filter((m) => samples.has(m.id)),
  });
}
