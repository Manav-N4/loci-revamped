# Decisions log

Product and build choices not spelled out in CLAUDE.md.

- **Creator trail language: Hindi.** Browsers rarely ship a Kannada `speechSynthesis` voice, so a missing Kannada clip would fall back badly. Hindi has reliable `hi-IN` fallback voices.
- **Base image: `node:22-slim`** instead of `node:20-slim`. Node 20 reached end of life in April 2026, and Next 16 needs Node ≥ 20.9.
- **TypeScript pinned to 5.9.** TS 7 (native) is new, and Next's type-check integration targets 5.x.
- **Fonts: system stack only** (rounded sans, plus a handwritten face for instant-photo captions). `next/font/google` would fetch at build time, which breaks the no-network Docker rule.
- **Seed path coordinates use GeoJSON order `[lng, lat]`**, matching `area.geojson` and `d3-geo`.
- **Data store seeds itself twice over:** the Docker entrypoint copies the seed into `/data`, and `lib/store.ts` also seeds on first read. Local `npm run dev` then works with `./.data` and needs no setup.
- **The seed is versioned.** When `data/seed/db.json` has a higher `version` than the copy in the `/data` volume, the store swaps in the seeded content but keeps your journeys and your captures (ids starting `cap-`). Re-seeding during the day therefore needs no `docker compose down -v`.
- **Trail paths are hand-picked junctions snapped to OSM street vertices**, with no graph routing. A check confirms every path vertex lies on a street.
- **Seeded cast:** Ananya (friend, English, intimate trail), Rohan (friend, no trail; for traces and sharing), Imran Qadri (trusted creator, Hindi), Meera Walks (creator, paid ₹49). All are fictional, with illustrated avatars.
- **Place names in moments use public landmarks** (parks, temples, named roads). Businesses are described generically ("a chai cart", "an old Iyengar bakery") so no real shop is put into fictional quotes.
- **Paid trail API** returns only place name, location and the first instant for each moment. Story, audio and transcript stay server-side.
- **About 1 in 3 traces carries a sample moment.** That's enough to reward tapping, without turning the map into a feed.
- **The walker pauses at each trigger.** Approaching waits for Listen or Keep walking, and arriving waits for Keep walking. At 20x you would otherwise pass a moment before you could choose. Listening resumes the walk, so you arrive while the note plays.
- **Triggers use distance along the trail, not straight-line distance.** Each frame stops at the 80 m and 25 m thresholds, so every trigger fires once and in order, even at 20x or after "Skip to next moment".
- **The base map renders on the server** (roughjs for main/street roads, plain paths + displacement filter for small streets, a wave pattern on water). Footpaths, POIs and landmark sketches are left out for restraint. `roughjs` and the GeoJSON never reach the client.
- **Trails that start at the same corner fan their pfp markers apart**, so each face stays tappable. Ananya and Imran share an origin.
- **A journey is created lazily**: on your first capture, or when a walk completes. Abandoned walks with nothing captured leave no record. Only finished walks (`endedAt`) remove a trail from suggestions.
- **Captures are named after the nearest named OSM street** ("near 4th B Main Road"), computed server-side.
- **Voice notes keep the browser's real MIME type** (`audio/webm;codecs=opus` on Chrome, `audio/mp4` on Safari). The media route serves that type and supports byte ranges for Safari playback.
- **Sarvam is not called in this build.** Voice notes show "Transcript · key not set", or "Transcription available with key" when `SARVAM_API_KEY` is set.
- **The first-open card is global** (in the layout) and remembered in `localStorage`.
