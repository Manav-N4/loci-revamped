# Demo video and pitch deck

## Format

One continuous **phone screen recording** of the app, with your voiceover. No street footage. The prototype's "Walk from anywhere" mode moves you along the trail, and LOCI's triggers fire as if you were there. Say it once, early and plainly: "This prototype lets you walk a trail from anywhere. In the full build, this is your real location."

**Recording setup (best to fallback):**
1. HTTPS live link opened on your phone, phone's built-in screen recorder (mic works because it's HTTPS).
2. Desktop Chrome, device emulation at 390 x 844, screen capture at 60 fps (localhost, so mic works).

Use "Skip to next moment" and 20x speed to keep pacing tight. Rehearse twice before the real take.

## Voice notes (record at your desk, 14:45 to 15:15)

- 8 clips: 4 for the friend trail (English), 4 for the creator trail (Kannada or Hindi). 20 to 40 seconds each.
- Real human voices: you, a friend, a family member. Talk about what you'd actually notice at that spot in AECS Layout from memory (a chai stall, a shortcut, a tree, a temple, an evening sound). Talk like you're telling a friend, not like a guide.
- Earphone mic, quiet room, phone voice recorder. Name files `friend-1.m4a` ... `creator-4.m4a` and give them to Claude Code to convert and wire in.
- AI narration only as the fallback for any clip you don't record (marked "narrated" in the app).
- Optional: if you have your own camera-roll photos of these spots, add them; otherwise the illustrated instants stay.

## Shot list (3:00 max, aim for 2:40)

| Time | Beat | On screen |
|---|---|---|
| 0:00 to 0:15 | Problem: what a friend noticed in a place gets lost in a chat message and a Maps pin. | Home screen, first-time state. |
| 0:15 to 0:25 | Identity line + honest framing ("walk from anywhere"). | First-open card. |
| 0:25 to 0:45 | Discovery. | "Explore around you", home dissolves into the map. Traces, pfps, tap Ananya, hook card. |
| 0:45 to 1:35 | Walking the trail (hero). | Walk starts, approaching cue, **Listen** (real voice plays), next one **Keep walking**, arrival bloom, instant photo. |
| 1:35 to 1:55 | Capture your own. | Tap camera, instant appears; long press, voice note, node drops onto your thread. |
| 1:55 to 2:15 | Step back. | Map to timeline: heard, skipped, your captures. |
| 2:15 to 2:30 | Share. | "Made for you" link, recipient view. Back home: last thread now shows today. |
| 2:30 to 2:40 | Close. | The loop, LOCI wordmark. |

Upload as Unlisted on YouTube, repo link in the description.

## Pitch deck (judges read the text, so every slide states its point in words)

1. **Title**: LOCI, plus the one-line identity.
2. **Problem**: who has it (people exploring a city, new residents, travellers in India) and why current tools fail (Maps and review apps give comprehensive data in English, not what a trusted person noticed; local, regional-language knowledge never makes it in).
3. **Solution**: threads, moments, following a trail, voice-first capture, private/intimate/public sharing. One sentence each.
4. **How it works + what the prototype does today**: the loop; then plainly list what truly works (walk-from-anywhere engine, listen/skip triggers, instant + voice capture, saved journeys, timeline, share link) and what is mocked (other users, traces, paid trails). Say real-time location is the full build.
5. **Who it's for and how many**: primary = people who consume trails (urban explorers, domestic travellers); secondary = creators (travel creators, guides, locals). Use cited figures for Indian smartphone users, domestic tourism trips, and the creator economy. Find and cite current sources; do not use unsourced numbers.
6. **Why now / why India-first**: Indian-language voice AI is now usable; cultural depth that can't be scraped from the web.
7. **What it depends on and what happens if it fails or gets costly**:
   - Map data: OpenStreetMap, open data, baked into the app. No per-request cost.
   - Voice capture: the browser's built-in recorder. No cost.
   - Transcription: Sarvam AI (optional). If it gets costly or stops: the app works without it (the prototype already starts with no keys), voice notes stay playable, transcription can switch to another Indian-language STT provider (e.g. Gnani) or an open-source model self-hosted, and it can run only on public trails to cap cost.
   - Hosting: a standard container, portable across providers.
   - Key point to state: the core product is human recordings plus a map; AI is ambient infrastructure, so no single model is a point of failure.
8. **Launch plan**: seed one neighborhood (AECS Layout, Brookefield) with 20 to 30 trails from friends, local guides and a handful of travel creators before opening; give creators the intimate share link as a gift tool they'd use anyway; campus and student networks for first consumers; creators bring their audiences, then paid trails give them a reason to stay; expand neighborhood by neighborhood, not city by city.
9. **Business model (hypothesis)**: paid trails with creator revenue share; later, premium features. Label it as a hypothesis.
10. **Team and ask**: who you are, what you'd do next (next neighborhoods, creator tools, real voice provider evaluation).

Export to PDF with real text (not slides flattened into images).
