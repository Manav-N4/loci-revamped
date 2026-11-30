/**
 * Builds data/seed/db.json from data/area.geojson + the hand-written content below.
 * Trail paths are hand-picked junctions, each snapped to a real OSM street vertex;
 * between two junctions on the same way we follow that way's own geometry.
 *   npm run build-seed
 */
import fs from "node:fs";
import path from "node:path";
import type { DB, LatLng, Moment, Person, Trace, TrailRecord } from "../lib/types";

const area = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/area.geojson"), "utf8"));
const [W, S, E, N] = area.bbox as number[];

// Waypoints are authored in a 1400x1400 px frame over the bbox (see scratch debug map).
const px = (x: number, y: number): LatLng => [W + (x / 1400) * (E - W), N - (y / 1400) * (N - S)];

type Road = { id: string; cls: string; coords: LatLng[] };
const roads: Road[] = area.features
  .filter((f: any) => f.properties.kind === "road" && f.properties.cls !== "foot")
  .map((f: any) => ({ id: f.properties.id, cls: f.properties.cls, coords: f.geometry.coordinates }));

const M_PER_DEG_LAT = 111320;
const kLng = Math.cos((((S + N) / 2) * Math.PI) / 180) * M_PER_DEG_LAT;
const dist = (a: LatLng, b: LatLng) => Math.hypot((a[0] - b[0]) * kLng, (a[1] - b[1]) * M_PER_DEG_LAT);

function snap(p: LatLng) {
  let best = { d: Infinity, road: roads[0], i: 0 };
  for (const road of roads)
    road.coords.forEach((c, i) => {
      const d = dist(p, c);
      if (d < best.d) best = { d, road, i };
    });
  return best;
}

function pathThrough(waypoints: LatLng[]): LatLng[] {
  const snapped = waypoints.map(snap);
  const out: LatLng[] = [snapped[0].road.coords[snapped[0].i]];
  for (let k = 1; k < snapped.length; k++) {
    const a = snapped[k - 1], b = snapped[k];
    const target = b.road.coords[b.i];
    // Same way: follow its geometry. Otherwise: a's way may contain b's vertex.
    const ai = a.road.coords.findIndex((c) => dist(c, target) < 1);
    if (a.road === b.road || ai >= 0) {
      const j = a.road === b.road ? b.i : ai;
      const step = j >= a.i ? 1 : -1;
      for (let i = a.i + step; step > 0 ? i <= j : i >= j; i += step) out.push(a.road.coords[i]);
    } else {
      out.push(target);
    }
  }
  return out.map(([x, y]) => [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6]);
}

const lengthM = (p: LatLng[]) => p.slice(1).reduce((s, c, i) => s + dist(p[i], c), 0);

function nearestOnPath(p: LatLng, path: LatLng[]): LatLng {
  let best: LatLng = path[0];
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    const dx = (b[0] - a[0]) * kLng, dy = (b[1] - a[1]) * M_PER_DEG_LAT;
    const t = Math.max(0, Math.min(1, (((p[0] - a[0]) * kLng) * dx + ((p[1] - a[1]) * M_PER_DEG_LAT) * dy) / (dx * dx + dy * dy || 1)));
    const q: LatLng = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if (dist(q, p) < dist(best, p)) best = q;
  }
  return [Math.round(best[0] * 1e6) / 1e6, Math.round(best[1] * 1e6) / 1e6];
}

// ---------------- people ----------------
const people: Person[] = [
  { id: "you", name: "You", pfpUrl: "/avatars/you.svg", isFriend: false },
  { id: "ananya", name: "Ananya", pfpUrl: "/avatars/ananya.svg", isFriend: true },
  { id: "rohan", name: "Rohan", pfpUrl: "/avatars/rohan.svg", isFriend: true },
  { id: "imran", name: "Imran Qadri", pfpUrl: "/avatars/imran.svg", isFriend: false, trusted: true },
  { id: "meera", name: "Meera Walks", pfpUrl: "/avatars/meera.svg", isFriend: false },
];

// ---------------- trails ----------------
type MomentSpec = { at: LatLng; placeName: string; story: string; transcript: string; minute: number };
type TrailSpec = Omit<TrailRecord, "path" | "momentIds" | "startedAt"> & {
  startedAt: string;
  waypoints: LatLng[];
  moments: MomentSpec[];
  photoPrefix: string;
  audioPrefix?: string;
  audioLang: string;
};

const trails: TrailSpec[] = [
  {
    id: "t-ananya",
    ownerId: "ananya",
    creatorId: "ananya",
    kind: "friend",
    title: "Ananya's slow evening loop",
    neighborhood: "AECS Layout",
    startedAt: "2026-11-22T17:10:00+05:30",
    visibility: "intimate",
    sharedWith: ["you"],
    hook: "The walk I do when I need to think. A chai cart that knows my order, a tree that drops flowers on 4th B Main, and the park bench where the evening actually starts.",
    durationMin: 25,
    audioLanguage: "English",
    journeysCreated: 6,
    photoPrefix: "friend",
    audioPrefix: "friend",
    audioLang: "en-IN",
    waypoints: [px(455, 738), px(568, 716), px(548, 540), px(552, 385), px(708, 396), px(708, 500), px(708, 590), px(805, 572), px(807, 668), px(905, 662)],
    moments: [
      {
        at: px(560, 650),
        minute: 4,
        placeName: "Chai cart, 4th B Main",
        story: "He's here from five. Ask for less sugar and he'll remember next time.",
        transcript:
          "Okay, so this is the chai cart. He sets up around five, and if you come twice he remembers how you take it. I always stand on the left side because that's where the breeze comes from. Get the ginger one. Trust me.",
      },
      {
        at: px(550, 470),
        minute: 9,
        placeName: "The flowering tree, 4th B Main",
        story: "In November it drops orange flowers all over the road. Look down, not up.",
        transcript:
          "Look down. Right now. See all the orange on the road? That's from this tree. In November it just keeps dropping them. I don't know its name, I've never looked it up, and I kind of don't want to.",
      },
      {
        at: px(708, 480),
        minute: 15,
        placeName: "AECS Layout Park",
        story: "Second bench from the gate. The evening starts here when the walkers come in.",
        transcript:
          "This is the park. Go in through the small gate and take the second bench. Around six, all the uncles start their rounds and someone always has a radio. That's when it feels like the evening has properly started.",
      },
      {
        at: px(850, 666),
        minute: 22,
        placeName: "60th Main Road corner",
        story: "The shortcut home. The lane is quiet even when the main road isn't.",
        transcript:
          "And this is my shortcut. The main road is right there, all horns, but this stretch is weirdly quiet. I end every walk here. If you've made it this far, you've basically done my whole evening.",
      },
    ],
  },
  {
    id: "t-imran",
    ownerId: "imran",
    creatorId: "imran",
    kind: "creator",
    title: "Purani Brookefield, mandir se mandir",
    neighborhood: "AECS Layout",
    startedAt: "2026-11-15T07:00:00+05:30",
    visibility: "public",
    hook: "Before the tech parks, these lanes were village roads between two temples. Walk them with me in Hindi and hear what the old residents still remember.",
    durationMin: 30,
    audioLanguage: "Hindi",
    journeysCreated: 14,
    photoPrefix: "creator",
    audioPrefix: "creator",
    audioLang: "hi-IN",
    waypoints: [px(450, 745), px(490, 1000), px(528, 1190), px(780, 1192), px(858, 1195), px(856, 1262), px(1185, 1270), px(1187, 1115)],
    moments: [
      {
        at: px(470, 870),
        minute: 5,
        placeName: "The long road south",
        story: "This was a cart track to Kundalahalli. The new houses still follow its bend.",
        transcript:
          "यह सड़क देखिए। पहले यहाँ बैलगाड़ी चलती थी, कुंदलहल्ली तक। नए घर बन गए, लेकिन सड़क का मोड़ वही पुराना है। ध्यान से देखिए, हर घर थोड़ा तिरछा है।",
      },
      {
        at: px(530, 1190),
        minute: 11,
        placeName: "Lakshmi Narayana Temple Road",
        story: "The road is named for the temple. Morning aarti carries all the way down.",
        transcript:
          "यह लक्ष्मी नारायण मंदिर रोड है। सुबह सात बजे आरती की आवाज़ यहाँ तक आती है। अगर आप अभी सुनें, तो घंटी की आवाज़ शायद आपको भी सुनाई दे।",
      },
      {
        at: px(858, 1230),
        minute: 18,
        placeName: "The old bakery corner",
        story: "An Iyengar bakery has stood near here for decades. Come at four for the fresh batch.",
        transcript:
          "यहाँ पास में एक पुरानी अयंगार बेकरी है। चार बजे ताज़ा ब्रेड निकलती है, और पूरी गली में खुशबू फैल जाती है। दिलकुश ज़रूर खाइए।",
      },
      {
        at: px(1195, 1150),
        minute: 27,
        placeName: "Shri Anjaneya Swami Temple",
        story: "The second temple. The old route ends here, under the peepal.",
        transcript:
          "और यह दूसरा मंदिर, श्री आंजनेय स्वामी। पुराने लोग कहते हैं कि यह रास्ता एक मंदिर से दूसरे मंदिर तक जाता था। यहाँ पीपल के नीचे थोड़ा रुकिए।",
      },
    ],
  },
  {
    id: "t-meera",
    ownerId: "meera",
    creatorId: "meera",
    kind: "paid",
    title: "Kundalahalli Lake at first light",
    neighborhood: "AECS Layout",
    startedAt: "2026-11-08T06:00:00+05:30",
    visibility: "public",
    hook: "Herons, a fisherman who has worked this lake for 30 years, and the one spot where the whole sky sits in the water at 6:20 am. My best dawn walk in Brookefield.",
    durationMin: 35,
    audioLanguage: "English",
    journeysCreated: 22,
    priceInr: 49,
    photoPrefix: "paid",
    audioLang: "en-IN",
    waypoints: [px(990, 600), px(1075, 628), px(1135, 622), px(1160, 690), px(1300, 752), px(1395, 748)],
    moments: [
      { at: px(1100, 625), minute: 6, placeName: "Shivalayam Street", story: "", transcript: "" },
      { at: px(1160, 690), minute: 16, placeName: "Lake edge", story: "", transcript: "" },
      { at: px(1300, 752), minute: 28, placeName: "Kundalahalli Lake Path", story: "", transcript: "" },
    ],
  },
];

const moments: Moment[] = [];
const trailRecords: TrailRecord[] = trails.map((t) => {
  const p = pathThrough(t.waypoints);
  const start = new Date(t.startedAt).getTime();
  const ids = t.moments.map((m, i) => {
    const at = nearestOnPath(m.at, p);
    const id = `${t.id}-m${i + 1}`;
    moments.push({
      id,
      threadId: t.id,
      lng: at[0],
      lat: at[1],
      at: new Date(start + m.minute * 60000).toISOString(),
      placeName: m.placeName,
      ...(t.kind !== "paid" && {
        photoUrl: `/media/${t.photoPrefix}-${i + 1}.svg`,
        audioUrl: `/audio/${t.audioPrefix}-${i + 1}.m4a`,
        audioLang: t.audioLang,
        transcript: m.transcript,
        story: m.story,
      }),
      ...(t.kind === "paid" && i === 0 && { photoUrl: "/media/paid-1.svg" }),
    });
    return id;
  });
  const { waypoints, moments: _m, photoPrefix, audioPrefix, audioLang, ...rest } = t;
  return { ...rest, path: p, momentIds: ids };
});

// ---------------- traces: slices of real streets ----------------
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
const rand = rng(42);
const candidates = roads.filter((r) => r.cls !== "main" && lengthM(r.coords) > 90);
const traceSamples: { scene: string; place: string; story: string }[] = [
  { scene: "trace-1", place: "Flowers on a compound wall", story: "Someone's bougainvillea, spilling onto the road." },
  { scene: "trace-2", place: "Evening chai", story: "Two cups, one bench, no hurry." },
  { scene: "trace-3", place: "Shade on the cross road", story: "The only shade on this stretch at noon." },
  { scene: "trace-4", place: "Festival lights", story: "Strung across the lane since Diwali. Nobody's taken them down." },
  { scene: "trace-5", place: "Sunset over the rooftops", story: "From here you can see the sky go orange behind the water tank." },
  { scene: "trace-6", place: "Quiet corner", story: "Kids play cricket here every Sunday at 7." },
];
const traces: Trace[] = [];
const used = new Set<string>();
while (traces.length < 40 && used.size < candidates.length) {
  const r = candidates[Math.floor(rand() * candidates.length)];
  if (used.has(r.id)) continue;
  used.add(r.id);
  // Optionally extend with a way that starts where this one ends.
  let p = [...r.coords];
  const next = candidates.find((o) => !used.has(o.id) && dist(o.coords[0], p[p.length - 1]) < 2);
  if (next && rand() < 0.6) p = p.concat(next.coords.slice(1));
  const id = `tr-${traces.length + 1}`;
  const tr: Trace = { id, path: p.map(([x, y]) => [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6]) };
  if (traces.length % 3 === 0) {
    const s = traceSamples[(traces.length / 3) % traceSamples.length];
    const mid = p[Math.floor(p.length / 2)];
    const mId = `${id}-m1`;
    moments.push({
      id: mId,
      threadId: id,
      lng: mid[0],
      lat: mid[1],
      at: new Date(Date.parse("2026-11-01T00:00:00Z") + Math.floor(rand() * 28 * 86400000)).toISOString(),
      placeName: s.place,
      story: s.story,
      photoUrl: `/media/${s.scene}.svg`,
    });
    tr.sampleMomentId = mId;
  }
  traces.push(tr);
}

const db: DB = {
  version: 3,
  meId: "you",
  people,
  trails: trailRecords,
  moments,
  traces,
  journeys: [],
  demoPastThread: false,
  pastThread: {
    id: "j-past",
    trailId: "t-ananya",
    startedAt: "2026-11-28T17:20:00+05:30",
    endedAt: "2026-11-28T17:48:00+05:30",
    distanceM: Math.round(lengthM(trailRecords[0].path)),
    path: trailRecords[0].path,
    outcomes: { "t-ananya-m1": "heard", "t-ananya-m2": "heard", "t-ananya-m3": "skipped", "t-ananya-m4": "heard" },
    captureIds: [],
  },
};

const out = path.join(process.cwd(), "data/seed/db.json");
fs.writeFileSync(out, JSON.stringify(db, null, 1));
for (const t of trailRecords) console.log(t.id, t.kind, `${Math.round(lengthM(t.path))} m`, `${t.path.length} pts`);
console.log("moments", moments.length, "traces", traces.length, "size", (fs.statSync(out).size / 1024).toFixed(0), "KB");
