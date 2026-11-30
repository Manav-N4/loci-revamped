# LOCI

A city you explore where people you trust, and people worth trusting, have left trails for you to find.

LOCI is a voice-first, spatial exploration companion. A **thread** is one person's walk through a place: a hand-drawn line with **moments** attached (a photo, a voice note, a place). Following someone's thread is walking their **trail**. When you get close to one of their moments, LOCI tells you quietly, and you choose whether to listen.

This prototype is seeded in one neighbourhood: **AECS Layout, Brookefield, Bengaluru**. The streets are real OpenStreetMap geometry. The people and trails are seeded.

## Run it

```bash
docker compose up --build
```

Open http://localhost:3000.

You don't need a `.env` file or any keys.

## Walk from anywhere

This build doesn't use GPS. When you start a trail, your position moves along it on the map, and LOCI's cues fire as if you were walking it: a soft chime when a moment is near, a choice to **Listen** or **Keep walking**, and the moment opening when you arrive. You can change the speed, pause, or skip to the next moment. In the full build, this is your real location.

Whatever you capture on the way (an instant photo, a voice note) is saved to your thread and survives restarts. It's stored in the `loci-data` Docker volume.

## Optional key

| Variable | What it enables | Without it |
|---|---|---|
| `SARVAM_API_KEY` | Transcribes your captured voice notes (Sarvam AI speech-to-text) | Notes still record and play; the transcript reads "key not set" |

To set it, copy `.env.example` to `.env` and fill it in, then rerun `docker compose up --build`.

## Develop

```bash
npm install
npm run dev          # http://localhost:3000, data in ./.data
npm run fetch-osm    # one-off: refresh data/area.geojson from OpenStreetMap
npm run build-seed   # regenerate data/seed/db.json
```

Map data © OpenStreetMap contributors, ODbL.
