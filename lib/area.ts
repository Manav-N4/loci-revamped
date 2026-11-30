import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { LatLng } from "./types";

type Feature = {
  properties: { kind: string; cls?: string; hw?: string; name?: string; id: string };
  geometry: { type: string; coordinates: unknown };
};

let cached: Feature[] | null = null;

export function areaFeatures(): Feature[] {
  if (cached) return cached;
  const file = path.join(process.cwd(), "data", "area.geojson");
  const g = JSON.parse(fs.readFileSync(file, "utf8")) as { features: Feature[] };
  cached = g.features.filter((f) => ["road", "water", "park"].includes(f.properties.kind));
  return cached;
}

/** Name of the nearest named street, for captions on your own captures. */
export function nearestStreetName(p: LatLng): string | undefined {
  let best = Infinity;
  let name: string | undefined;
  for (const f of areaFeatures()) {
    if (f.properties.kind !== "road" || !f.properties.name) continue;
    for (const c of f.geometry.coordinates as LatLng[]) {
      const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2;
      if (d < best) {
        best = d;
        name = f.properties.name;
      }
    }
  }
  return name;
}
