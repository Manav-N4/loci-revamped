import { project, wobblePath } from "@/lib/geo";
import type { LatLng } from "@/lib/types";

/** A small fragment of map: your thread fitted to a box, with its nodes. */
export default function ThreadSketch({
  path,
  nodes,
  height = 120,
}: {
  path: LatLng[];
  nodes: { p: LatLng; tone: "heard" | "skipped" | "own" }[];
  height?: number;
}) {
  const pts = [...path, ...nodes.map((n) => n.p)].map(project);
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const pad = 14;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const w = Math.max(60, Math.max(...xs) - minX + pad);
  const h = Math.max(40, Math.max(...ys) - minY + pad);
  return (
    <svg viewBox={`${minX} ${minY} ${w} ${h}`} className="w-full" style={{ height }} preserveAspectRatio="xMidYMid meet">
      {path.length > 1 && (
        <path d={wobblePath(path, 1.4, 5)} fill="none" stroke="#c8643b" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {nodes.map((n, i) => {
        const [x, y] = project(n.p);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={n.tone === "own" ? 4.5 : 4}
            fill={n.tone === "skipped" ? "#f8efe0" : n.tone === "own" ? "#d98e3a" : "#c8643b"}
            stroke={n.tone === "own" ? "#f8efe0" : "#c8643b"}
            strokeWidth={1.6}
            opacity={n.tone === "skipped" ? 0.7 : 1}
          />
        );
      })}
    </svg>
  );
}
