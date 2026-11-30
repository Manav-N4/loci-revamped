import BaseMap from "@/components/BaseMap";
import MapScreen from "@/components/MapScreen";
import { keyStatus } from "@/lib/env";
import { listTrails } from "@/lib/queries";
import { readDB } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function MapPage({ searchParams }: { searchParams: Promise<{ trail?: string }> }) {
  const { trail } = await searchParams;
  const db = readDB();
  const samples = new Set(db.traces.map((t) => t.sampleMomentId).filter(Boolean));
  return (
    <MapScreen
      base={<BaseMap />}
      trails={listTrails()}
      traces={db.traces}
      traceMoments={db.moments.filter((m) => samples.has(m.id))}
      sarvam={keyStatus().sarvam}
      initialTrailId={trail}
    />
  );
}
