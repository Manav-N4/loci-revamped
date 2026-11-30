import { updateDB } from "@/lib/store";
import { cleanJourney, newJourneyId } from "@/lib/journeys";

export const dynamic = "force-dynamic";

/** Save a finished walk (or start one). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const j = await updateDB((db) => {
    const journey = { ...cleanJourney(body), id: newJourneyId(), captureIds: [] as string[] };
    journey.startedAt ||= new Date().toISOString();
    db.journeys.push(journey);
    return journey;
  });
  return Response.json(j);
}
