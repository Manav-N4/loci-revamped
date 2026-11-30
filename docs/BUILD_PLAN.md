# LOCI hackathon build plan (deadline 23:59 IST today)

Prototype mode: **Walk from anywhere**. No real GPS. Seed area: AECS Layout, Brookefield, Bengaluru (real OSM streets, mock people and trails). See the "Hackathon scope" section in CLAUDE.md for what must truly work vs what is mock.

## Today's schedule (IST)

| Time | You (Manav) | Claude Code |
|---|---|---|
| 12:55 to 13:15 | Public repo, drop kit, commit, Prompt 1 | Plan M0 + M1 |
| 13:15 to 14:45 | Review, check map | M0 skeleton + Docker, M1 data, M2 map |
| 14:45 to 15:15 | **Record voice notes at your desk** (see DEMO_AND_PITCH.md) | M3 walk engine + triggers |
| 15:15 to 17:00 | Drop audio in, test triggers | M3 finish, M4 capture |
| 17:00 to 18:30 | Test end to end | M5 home, M6 revisit view |
| 18:30 to 19:30 | Deploy live link, test on phone | M7 share, polish |
| 19:30 to 20:00 | **Code freeze.** Fresh-clone Docker test. Push. | Constraint audit, README |
| 20:00 to 21:45 | Record phone screen walkthrough, edit, upload unlisted | |
| 21:45 to 23:15 | Deck, export PDF | |
| 23:15 to 23:59 | Submit. Buffer. | |

If behind at 18:30: M6 becomes a plain timeline, skip M7 and the live link (record from desktop mobile emulation instead).

---

## M0 · Skeleton that already passes the submission check (40 min)

- Next.js (App Router, TS, Tailwind), `output: "standalone"`, listen on `0.0.0.0:3000`.
- `Dockerfile` (multi-stage, `node:20-slim`, standalone output, copies `data/seed` and `public/`). On start, if `/data/db.json` is missing, copy seed into `/data`.
- `docker-compose.yml`:
  ```yaml
  services:
    loci:
      build: .
      ports:
        - "3000:3000"
      environment:
        - SARVAM_API_KEY=${SARVAM_API_KEY:-}
      volumes:
        - loci-data:/data
  volumes:
    loci-data:
  ```
- `.env.example` with `SARVAM_API_KEY=your-sarvam-key-here`.
- `/api/health` returns `{ ok: true, sarvam: "set" | "not set" }`.
- Parchment placeholder with LOCI wordmark in the phone-frame column.
- README: what LOCI is, `docker compose up --build`, open `http://localhost:3000`, "Walk from anywhere" explained, optional key.

**Done when:** fresh clone, no `.env`, `docker compose up --build`, `localhost:3000` shows LOCI. Stop; Manav commits.

## M1 · Map data and seed (45 min)

- `scripts/fetch-osm.ts`: geocode "AECS Layout, Brookefield, Bengaluru" via Nominatim, bbox ~1.5 km square around it (expected near lat 12.96, lng 77.71; verify). Overpass: highways with type, lakes, parks, named points. Simplify, write `data/area.geojson`, commit. Docker never runs this. If Overpass fails, hand-author a street skeleton.
- `data/seed/db.json` (mock but believable, every path follows real OSM streets):
  - `you` + 4 people (2 friends, 2 creators; one `trusted`) with illustrated avatar pfps (generated SVG, not photos of real people).
  - **Friend trail** (English, ~25 min, 4 moments) by "Ananya".
  - **Creator trail** (Kannada or Hindi, ~30 min, 4 moments).
  - **Paid trail** (locked, hook + price only).
  - No "last thread" for `you` at first: home shows the first-time state until you complete a walk or capture something. Add one seeded past thread only as a fallback flag for the demo.
  - 30 to 50 faint traces, some with a sample moment.
  - Each moment: `audioUrl` slot (`public/audio/<trail>-<n>.webm|m4a`), `transcript`, short `story`, place name, and an instant-photo image (illustrated postcard-style SVG or a real photo if provided in `public/media/`).
- Missing audio file → `speechSynthesis` reads `transcript` (`kn-IN` / `hi-IN` / `en-IN`) with a tiny "narrated" tag so it's honest.

**Done when:** `/api/trails` and `/api/home` serve the seed. Stop; Manav commits.

## M2 · The map (70 min)

- `d3-geo` Mercator fitted to the bbox; main roads via `roughjs` (memoized), minor streets thin with a displacement filter; lakes with wave sketches; landmark sketches; decorative sketches where traces are sparse.
- Layers: base, streets, traces, trails (faint + origin pfp), your thread (terracotta), nodes, pfp markers, "you" dot, mascot at edge.
- Pan + pinch zoom.
- Tap trace → its single sample moment. Tap pfp → icon lifts, **hook card**: hook (≤200 chars), name, friend/creator label, journeys, audio language, duration, free/paid, "Walk this trail" (or lock + price).

**Done when:** it looks like an illustrated world, not a data layer. Stop; Manav commits.

## M3 · Walk engine and triggers, the core (90 min)

- Sim walker along the trail `path`: auto-walk at walking pace, speed 1x / 5x / 20x, pause, **"Skip to next moment"** (for demo pacing), progress scrubber. Optional: drag the "you" dot along the path to walk manually.
- Proximity states: `wandering` → `approaching` (<80 m) → `arrived` (<25 m) → `passed`.
- Approaching: WebAudio chime + vibrate (if supported) + mascot `found` + slide-up card "Ananya left a voice note just ahead" with **Listen** / **Keep walking**. Listen opens a player (waveform-ish progress, transcript toggle). Keep walking dismisses; the node stays marked "skipped" and can be replayed later.
- Arrived: node bloom + moment card (instant photo, story, place).
- Between moments: just "next moment · ~240 m".
- Your thread draws behind you with hand-drawn wobble.
- Completion card: "You walked Ananya's trail. 4 moments, 3 heard, 1.6 km." Saves a real journey record (trail walked, heard/skipped per moment, your captures).
- First-open card: "This prototype lets you walk a trail from anywhere. Real-time location comes in the full build."

**Done when:** a trail can be walked start to finish at 20x, each trigger fires once in order, listen/skip both work, the journey is saved. Stop; Manav commits.

## M4 · Capture (50 min)

- Camera button (one tap) → `<input type="file" accept="image/*" capture="environment">` → shown as a tilted instant photo with the time and place name handwritten underneath.
- Long press (~450 ms) on the "you" dot → recording ring → release to stop. `MediaRecorder` → `/api/moments` multipart → `/data/uploads`.
- Both attach to the current simulated position + time on your active thread. No forms, no save buttons; a node drops onto your thread.
- Mic denied → quiet inline message.
- `SARVAM_API_KEY` set → transcribe (check Sarvam's current docs). Not set → "Transcript · key not set".

**Done when:** captures survive a container restart and show in your journey. Stop; Manav commits.

## M5 · Home screen (45 min)

- Zone 1 · Your last thread: from your real latest journey (map fragment, nodes, tilted instant, place, date, specific mascot line from `lib/mascot.ts`, e.g. "You heard 3 of Ananya's moments in AECS Layout today."). First-time: "Your first trail starts whenever you're ready."
- Zone 2 · One suggestion: not yet walked, friend > trusted creator > creator. "Something different?" reveals 2 to 3 more.
- Zone 3 · "Explore around you · AECS Layout" → home dissolves into the map.
- No nav bar, search, badges, feed.

**Done when:** after one walk, the home screen visibly reflects it. Stop; Manav commits.

## M6 · Revisiting view (50 min; fallback = plain timeline)

- "Step back" → map shrinks to a small top element, thread straightens into a vertical timeline; cards for heard moments, skipped moments (faded), and your own captures (instants, voice notes).
- Framer Motion shared `layoutId` so it reads as one object shifting orientation. Tapping a card moves the small map.

**Done when:** smooth enough for a hero shot. Stop; Manav commits.

--- **CUT LINE** (above = the submission) ---

## M7 · Intimate share (40 min)

- "Share with someone" on your journey → `/t/[id]` with an optional "made for you" note. Recipient sees "Manav made this for you", then walks it from anywhere.

## M8 · Live link (30 min)

- Deploy the same Docker image to a container host with HTTPS and a volume at `/data` (e.g. Render, Railway, Fly.io). Needed to record on a real phone with working mic. Also earns the bonus.

---

## Final pre-submission checklist

- [ ] Repo public.
- [ ] Fresh clone, no `.env`, `docker compose up --build` → `localhost:3000` shows home.
- [ ] No secrets in git history; `.env.example` placeholders only.
- [ ] "key not set" shows cleanly.
- [ ] Seeded audio loads inside Docker; repo stays light (compress audio, ~64 kbps).
- [ ] README explains "Walk from anywhere" and a 60-second try-it path.
- [ ] Commit history (Manav's own commits) shows steady work today.
