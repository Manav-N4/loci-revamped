import "server-only";
import rough from "roughjs";
import { areaFeatures } from "@/lib/area";
import { project } from "@/lib/geo";
import type { LatLng } from "@/lib/types";

// Static illustrated base, rendered once on the server. Rough strokes for main and street
// roads, plain paths + displacement filter for small streets, wave sketches on water.

const ring = (pts: LatLng[]) =>
  pts.map((p, i) => `${i ? "L" : "M"}${project(p).map((v) => v.toFixed(1)).join(",")}`).join("") + "Z";

const line = (pts: LatLng[]) =>
  pts.map((p, i) => `${i ? "L" : "M"}${project(p).map((v) => v.toFixed(1)).join(",")}`).join("");

let memo: React.ReactNode | null = null;

export default function BaseMap() {
  if (memo) return memo;
  const gen = rough.generator();
  const feats = areaFeatures();

  const parks: string[] = [];
  const water: string[] = [];
  const waterRough: string[] = [];
  const small: string[] = [];
  const main: string[] = [];
  const street: string[] = [];

  let seed = 7;
  for (const f of feats) {
    const { kind, cls } = f.properties;
    if (kind === "park") {
      for (const r of f.geometry.coordinates as LatLng[][]) parks.push(ring(r));
    } else if (kind === "water") {
      const outer = (f.geometry.coordinates as LatLng[][])[0];
      water.push(ring(outer));
      const d = gen.polygon(outer.map(project), { roughness: 1.4, bowing: 1, stroke: "#7f9fa3", strokeWidth: 1.4, seed: seed++ });
      for (const p of gen.toPaths(d)) waterRough.push(p.d);
    } else if (kind === "road") {
      const pts = f.geometry.coordinates as LatLng[];
      if (cls === "small") small.push(line(pts));
      else if (cls === "main" || cls === "street") {
        const d = gen.linearPath(pts.map(project), {
          roughness: cls === "main" ? 0.9 : 0.7,
          bowing: 0.6,
          strokeWidth: 1,
          seed: seed++,
          disableMultiStroke: cls !== "main",
        });
        for (const p of gen.toPaths(d)) (cls === "main" ? main : street).push(p.d);
      }
    }
  }

  memo = (
    <g>
      <defs>
        <filter id="hand" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <pattern id="waves" width="26" height="16" patternUnits="userSpaceOnUse">
          <path d="M3 9 q3 -4 6 0 t6 0" fill="none" stroke="#6f9196" strokeWidth="0.9" strokeLinecap="round" opacity="0.55" />
          <path d="M15 3 q2.5 -3 5 0" fill="none" stroke="#6f9196" strokeWidth="0.8" strokeLinecap="round" opacity="0.4" />
        </pattern>
      </defs>
      <g fill="#dfe0bf" opacity="0.7">
        {parks.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g>
        {water.map((d, i) => (
          <g key={i}>
            <path d={d} fill="#c9d9d3" />
            <path d={d} fill="url(#waves)" />
          </g>
        ))}
        {waterRough.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#7f9fa3" strokeWidth="1.3" strokeLinecap="round" />
        ))}
      </g>
      <g filter="url(#hand)" fill="none" stroke="#c9b797" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" opacity="0.85">
        {small.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g fill="none" stroke="#b8a382" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {street.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {main.map((d, i) => (
          <path key={`c${i}`} d={d} stroke="#a48c68" strokeWidth="7" />
        ))}
        {main.map((d, i) => (
          <path key={i} d={d} stroke="#f6efe2" strokeWidth="4.2" />
        ))}
      </g>
    </g>
  );
  return memo;
}
