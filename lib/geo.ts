import { geoMercator } from "d3-geo";
import type { LatLng } from "./types";

// One fixed world projection shared by server (base map) and client (trails, walker).
export const WORLD = 1000;
const BBOX: [number, number, number, number] = [77.708629, 12.957794, 77.722456, 12.971268];

export function makeProjection() {
  const [w, s, e, n] = BBOX;
  return geoMercator().fitSize([WORLD, WORLD], {
    type: "MultiPoint",
    coordinates: [
      [w, s],
      [e, n],
    ],
  });
}

const proj = makeProjection();
export const project = (p: LatLng): [number, number] => proj(p as [number, number]) as [number, number];

export const CENTRE: LatLng = [77.715543, 12.964531];

const R = 6371000;
export function meters(a: LatLng, b: LatLng) {
  const toRad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * toRad;
  const dLng = (b[0] - a[0]) * toRad;
  const la = a[1] * toRad;
  const lb = b[1] * toRad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type Measured = { path: LatLng[]; cum: number[]; total: number };

export function measure(path: LatLng[]): Measured {
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + meters(path[i - 1], path[i]));
  return { path, cum, total: cum[cum.length - 1] ?? 0 };
}

export function pointAt(m: Measured, d: number): LatLng {
  const { path, cum } = m;
  if (d <= 0) return path[0];
  if (d >= m.total) return path[path.length - 1];
  let i = 1;
  while (cum[i] < d) i++;
  const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
  const a = path[i - 1];
  const b = path[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/** The walked portion of a path, up to distance d. */
export function sliceTo(m: Measured, d: number): LatLng[] {
  const out: LatLng[] = [m.path[0]];
  for (let i = 1; i < m.path.length && m.cum[i] < d; i++) out.push(m.path[i]);
  out.push(pointAt(m, d));
  return out;
}

/** Distance along the path of the point nearest to p. */
export function alongOf(m: Measured, p: LatLng): number {
  const k = Math.cos((p[1] * Math.PI) / 180);
  let best = Infinity;
  let along = 0;
  for (let i = 1; i < m.path.length; i++) {
    const a = m.path[i - 1];
    const b = m.path[i];
    const ax = a[0] * k, ay = a[1], bx = b[0] * k, by = b[1], px = p[0] * k, py = p[1];
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    const qx = ax + dx * t, qy = ay + dy * t;
    const dist = (px - qx) ** 2 + (py - qy) ** 2;
    if (dist < best) {
      best = dist;
      along = m.cum[i - 1] + (m.cum[i] - m.cum[i - 1]) * t;
    }
  }
  return along;
}

/** Projected SVG path with a gentle hand-drawn wobble (deterministic). */
export function wobblePath(pts: LatLng[], amp = 1.2, seed = 1): string {
  if (pts.length < 2) return "";
  const xy = pts.map(project);
  let s = seed;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280 - 0.5;
  };
  let d = `M${xy[0][0].toFixed(1)},${xy[0][1].toFixed(1)}`;
  for (let i = 1; i < xy.length; i++) {
    const [x0, y0] = xy[i - 1];
    const [x1, y1] = xy[i];
    const mx = (x0 + x1) / 2 + rnd() * amp * 2;
    const my = (y0 + y1) / 2 + rnd() * amp * 2;
    d += ` Q${mx.toFixed(1)},${my.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }
  return d;
}

export const fmtM = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);
