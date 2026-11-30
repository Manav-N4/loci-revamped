import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { DB } from "./types";

// Docker sets DATA_DIR=/data (a volume). Locally we use ./.data.
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), ".data");
const SEED_DIR = process.env.SEED_DIR || path.join(process.cwd(), "data", "seed");
const DB_FILE = path.join(DATA_DIR, "db.json");

export const uploadsDir = () => path.join(DATA_DIR, "uploads");

/** Your own captures use this id prefix; they survive seed upgrades. */
export const CAPTURE_PREFIX = "cap-";

let checked = false;

function writeAtomic(db: DB) {
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

function ensureSeeded() {
  if (checked && fs.existsSync(DB_FILE)) return;
  fs.mkdirSync(path.join(DATA_DIR, "uploads"), { recursive: true });
  const seed = JSON.parse(fs.readFileSync(path.join(SEED_DIR, "db.json"), "utf8")) as DB;
  if (!fs.existsSync(DB_FILE)) {
    writeAtomic(seed);
  } else {
    // A newer seed (more trails, fixed paths) replaces seeded content but keeps what you made.
    const cur = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as DB;
    if ((cur.version ?? 0) < seed.version) {
      writeAtomic({
        ...seed,
        journeys: cur.journeys ?? [],
        moments: [...seed.moments, ...(cur.moments ?? []).filter((m) => m.id.startsWith(CAPTURE_PREFIX))],
      });
    }
  }
  checked = true;
}

let cache: { mtimeMs: number; db: DB } | null = null;

export function readDB(): DB {
  ensureSeeded();
  const { mtimeMs } = fs.statSync(DB_FILE);
  if (cache && cache.mtimeMs === mtimeMs) return cache.db;
  const db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as DB;
  cache = { mtimeMs, db };
  return db;
}

// Serialize writes inside this process; write atomically via tmp + rename.
let chain: Promise<unknown> = Promise.resolve();

export function updateDB<T>(fn: (db: DB) => T): Promise<T> {
  const run = chain.then(() => {
    const db = structuredClone(readDB());
    const out = fn(db);
    writeAtomic(db);
    cache = null;
    return out;
  });
  chain = run.catch(() => undefined);
  return run;
}
