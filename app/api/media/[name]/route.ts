import fs from "node:fs";
import path from "node:path";
import { readDB, uploadsDir } from "@/lib/store";

export const dynamic = "force-dynamic";

const BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  gif: "image/gif",
  webm: "audio/webm",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  aac: "audio/aac",
};

/** Serves your uploaded captures from the /data volume. */
export async function GET(req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  if (!/^cap-[a-z0-9]+\.[a-z0-9]+$/.test(name)) return new Response("not found", { status: 404 });
  const file = path.join(uploadsDir(), name);
  if (!fs.existsSync(file)) return new Response("not found", { status: 404 });

  const url = `/api/media/${name}`;
  const m = readDB().moments.find((x) => x.audioUrl === url || x.photoUrl === url);
  const type = m?.audioMime || BY_EXT[name.split(".").pop()!] || "application/octet-stream";
  const buf = fs.readFileSync(file);
  const size = buf.length;

  // Safari needs byte ranges to play audio.
  const range = req.headers.get("range");
  const head = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=3600" };
  const r = range && /bytes=(\d*)-(\d*)/.exec(range);
  if (r) {
    const start = r[1] ? parseInt(r[1], 10) : 0;
    const end = r[2] ? Math.min(parseInt(r[2], 10), size - 1) : size - 1;
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    return new Response(buf.subarray(start, end + 1), {
      status: 206,
      headers: { ...head, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(buf, { headers: { ...head, "Content-Length": String(size) } });
}
