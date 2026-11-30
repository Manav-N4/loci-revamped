import { readDB, updateDB } from "@/lib/store";
import { cleanJourney } from "@/lib/journeys";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const j = readDB().journeys.find((x) => x.id === id);
  return j ? Response.json(j) : Response.json({ error: "not found" }, { status: 404 });
}

/** Finish a journey that captures already started: path, distance, outcomes. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const c = cleanJourney(body);
  const j = await updateDB((db) => {
    const j = db.journeys.find((x) => x.id === id);
    if (!j) return null;
    if (c.endedAt) j.endedAt = c.endedAt;
    if (c.path.length) j.path = c.path;
    if (c.distanceM) j.distanceM = c.distanceM;
    j.outcomes = { ...j.outcomes, ...c.outcomes };
    return j;
  });
  return j ? Response.json(j) : Response.json({ error: "not found" }, { status: 404 });
}
