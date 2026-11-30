# Paste these into the Claude Code extension, one at a time

## Prompt 1 · Kickoff (use Plan mode)

Read CLAUDE.md and docs/BUILD_PLAN.md fully. This repo is empty apart from those docs. We are building the LOCI hackathon prototype described there.

Before writing code, give me a short plan for M0 and M1: folder structure, packages you will install, the Dockerfile approach, and how you will guarantee the app starts with no .env and no API keys. Flag anything in the plan that conflicts with the hard submission constraints. Then wait for my go.

## Prompt 2 · Execute

Go. Build M0, verify with `docker compose up --build` and a request to localhost:3000, then stop and give me a commit message. Don't commit; I commit myself. Then build M1 the same way. Stop after M1 and show me what the seed data looks like and the commands to verify.

## Prompt per milestone after that

Build M<N> from docs/BUILD_PLAN.md. Re-read the matching CLAUDE.md sections first. Meet its "Done when" check, run the build and docker compose, then stop, give me a commit message, and tell me what to look at.

## Useful follow-ups

- Map style check: "Take the current map and make it feel more like an illustrated old map with modern colors. Compare against the Visual language section of CLAUDE.md and list what is still off before changing anything."
- Constraint audit: "Audit the repo against the Hard submission constraints in CLAUDE.md. Do a fresh clone into /tmp, start it with no .env, and report pass/fail for each item."
- Decision log: "Add any product choices you made that are not in CLAUDE.md to docs/DECISIONS.md."
