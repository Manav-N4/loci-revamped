/**
 * One-off: fetch AECS Layout, Brookefield from OpenStreetMap and write data/area.geojson.
 * Docker never runs this; the output is committed.
 *   npm run fetch-osm
 */
import fs from "node:fs";
import path from "node:path";

const UA = "loci-prototype/0.1 (hackathon map extract)";
const HALF_KM = 0.75; // bbox is ~1.5 km square

type Pt = [number, number]; // [lng, lat]

async function geocode(): Promise<{ lat: number; lng: number }> {
  const q = encodeURIComponent("AECS Layout, Brookefield, Bengaluru");
  const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=5`, {
    headers: { "User-Agent": UA },
  });
  const hits = (await res.json()) as { lat: string; lon: string; name: string }[];
  if (!hits.length) throw new Error("geocode: no results");
  // Average the AECS hits (park + blocks) for a centre inside the layout.
  const aecs = hits.filter((h) => /AECS/i.test(h.name));
  const use = aecs.length ? aecs : hits;
  const lat = use.reduce((s, h) => s + +h.lat, 0) / use.length;
  const lng = use.reduce((s, h) => s + +h.lon, 0) / use.length;
  if (Math.abs(lat - 12.96) > 0.03 || Math.abs(lng - 77.71) > 0.03)
    throw new Error(`geocode looks wrong: ${lat},${lng}`);
  return { lat, lng };
}

function bboxAround(lat: number, lng: number) {
  const dLat = HALF_KM / 111.32;
  const dLng = HALF_KM / (111.32 * Math.cos((lat * Math.PI) / 180));
  return { s: lat - dLat, w: lng - dLng, n: lat + dLat, e: lng + dLng };
}

async function overpass(b: { s: number; w: number; n: number; e: number }) {
  if (process.env.OSM_RAW) return JSON.parse(fs.readFileSync(process.env.OSM_RAW, "utf8")) as { elements: any[] };
  const bb = `${b.s},${b.w},${b.n},${b.e}`;
  const q = `[out:json][timeout:60];
(
  way["highway"~"^(primary|secondary|tertiary|unclassified|residential|living_street|service|footway|path|pedestrian)$"](${bb});
  way["natural"="water"](${bb});
  way["water"](${bb});
  way["landuse"="reservoir"](${bb});
  way["leisure"~"^(park|garden|playground)$"](${bb});
  way["landuse"~"^(grass|recreation_ground)$"](${bb});
  node["name"]["amenity"](${bb});
  node["name"]["shop"](${bb});
  node["name"]["leisure"](${bb});
  node["name"]["tourism"](${bb});
  way["name"]["amenity"~"^(place_of_worship|school|hospital|marketplace)$"](${bb});
);
out geom tags;`;
  for (const host of ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
    try {
      const res = await fetch(host, {
        method: "POST",
        headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
        body: "data=" + encodeURIComponent(q),
      });
      if (res.ok) return (await res.json()) as { elements: any[] };
      console.warn(host, res.status);
    } catch (e) {
      console.warn(host, e);
    }
  }
  throw new Error("overpass failed on all hosts");
}

// Douglas–Peucker in local metres.
function simplify(pts: Pt[], tolM: number): Pt[] {
  if (pts.length < 3) return pts;
  const k = Math.cos((pts[0][1] * Math.PI) / 180) * 111320;
  const xy = pts.map(([x, y]) => [x * k, y * 111320]);
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let maxD = 0, idx = -1;
    const [ax, ay] = xy[a], [bx, by] = xy[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * xy[i][0] - dx * xy[i][1] + bx * ay - by * ax) / len;
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tolM && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

const r6 = (n: number) => Math.round(n * 1e6) / 1e6;

function roadClass(hw: string): "main" | "street" | "small" | "foot" {
  if (/^(primary|secondary)$/.test(hw)) return "main";
  if (/^(tertiary|unclassified)$/.test(hw)) return "street";
  if (/^(residential|living_street|service)$/.test(hw)) return "small";
  return "foot";
}

async function main() {
  const c = await geocode();
  const bbox = bboxAround(c.lat, c.lng);
  console.log("centre", c, "bbox", bbox);
  const { elements } = await overpass(bbox);
  const features: any[] = [];
  for (const el of elements) {
    const t = el.tags || {};
    if (el.type === "node") {
      features.push({
        type: "Feature",
        properties: { kind: "poi", id: `n${el.id}`, name: t.name, cat: t.amenity || t.shop || t.leisure || t.tourism },
        geometry: { type: "Point", coordinates: [r6(el.lon), r6(el.lat)] },
      });
      continue;
    }
    if (el.type !== "way" || !el.geometry) continue;
    const raw: Pt[] = el.geometry.map((g: any) => [g.lon, g.lat]);
    if (t.highway) {
      const cls = roadClass(t.highway);
      const coords = simplify(raw, cls === "main" ? 3 : 2).map(([x, y]) => [r6(x), r6(y)]);
      features.push({
        type: "Feature",
        properties: { kind: "road", id: `w${el.id}`, cls, hw: t.highway, name: t.name },
        geometry: { type: "LineString", coordinates: coords },
      });
    } else {
      const isWater = t.natural === "water" || t.water || t.landuse === "reservoir";
      const ring = simplify(raw.slice(0, -1), 3);
      const coords = [...ring, ring[0]].map(([x, y]) => [r6(x), r6(y)]);
      const closed = coords.length > 3;
      if (!closed) continue;
      features.push({
        type: "Feature",
        properties: {
          kind: isWater ? "water" : t.amenity ? "landmark" : "park",
          id: `w${el.id}`,
          name: t.name,
          cat: t.amenity || t.leisure || t.landuse,
        },
        geometry: { type: "Polygon", coordinates: [coords] },
      });
    }
  }
  const out = {
    type: "FeatureCollection",
    bbox: [r6(bbox.w), r6(bbox.s), r6(bbox.e), r6(bbox.n)],
    properties: { centre: [r6(c.lng), r6(c.lat)], source: "© OpenStreetMap contributors, ODbL" },
    features,
  };
  const file = path.join(process.cwd(), "data", "area.geojson");
  fs.writeFileSync(file, JSON.stringify(out));
  const counts = features.reduce<Record<string, number>>((m, f) => ((m[f.properties.kind] = (m[f.properties.kind] || 0) + 1), m), {});
  console.log("wrote", file, (fs.statSync(file).size / 1024).toFixed(0), "KB", counts);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
