# Dev A workflow: skeleton + scene content + play flow

Branch: `a/play-flow` (never work on `main`)
Read first: [../superpowers/specs/2026-12-06-kup-testi-design.md](../superpowers/specs/2026-12-06-kup-testi-design.md) · [../WORKPLAN.md](../WORKPLAN.md)

You own: `src/app/play/**`, `src/components/flow/**`, `src/content/**`, `src/lib/journey.ts`, project config (`package.json`, `next.config.*`, `tsconfig.json`).
Don't edit: `src/app/page.tsx`, `src/app/layout.tsx`, `globals.css`, `src/app/result/**` (Dev B), `src/app/api/**`, `src/lib/ai/**`, `public/scenes/**` (Dev C).

## Step 0: skeleton (0:00–0:45). B and C are waiting on this.

- [ ] `git checkout a/play-flow`
- [ ] `npx create-next-app@latest . --ts --tailwind --app --src-dir --eslint --use-npm` (keep `docs/`, `.claude/`, `CLAUDE.md`, `README.md`)
- [ ] `npm i @fal-ai/client` now, so Dev C doesn't touch `package.json`
- [ ] `src/content/types.ts`: copy the contract from the design doc exactly
- [ ] `src/content/scenes.ts`: `export const scenes: Scene[]`, all 8 in order, the **cube** scene complete (narration + questions from section 5 of the notes), the others with `id`, `title`, `baseImage` and TODO text
- [ ] `src/lib/journey.ts`: `loadJourney()`, `saveJourney()` (sessionStorage), `newJourney()` (with `crypto.randomUUID()`)
- [ ] Empty pages `/play`, `/result`. Stub routes `src/app/api/scene/route.ts` (returns the scene's `baseImage` after a 2 s delay) and `src/app/api/analysis/route.ts` (returns a placeholder text). Dev C replaces both
- [ ] `npm run build` passes → push → tell B and C: "skeleton is on `a/play-flow`, run `git fetch && git merge origin/a/play-flow`"

## Step 1: play flow with the cube scene (0:45–3:00)

Per scene:
- [ ] Full-screen base image (9:16, mobile first)
- [ ] Narration fades in line by line → the therapist's questions → one text box ("Ne görüyorsun, ne hissediyorsun?"), max 1,000 characters, "Devam"
- [ ] On submit: `POST /api/scene` with `{ sessionId, sceneId, answer, previousImageUrl }` (`previousImageUrl` = the last scene's generated image)
- [ ] While waiting: soft animation on the base image ("Dünyan şekilleniyor…"), and you can already start the next scene's narration
- [ ] When `imageUrl` arrives: crossfade base → user's image, hold a few seconds, then go on
- [ ] Errors: `429`/`502` → "Tekrar dene" button; if it fails again, continue with the base image (don't block the story)
- [ ] Save the `Journey` after each scene; after scene 8 → `router.push("/result")`
- [ ] Opening line before scene 1: "Düşünme. Aklına ilk gelen görüntüyü yaz."

**3:00 checkpoint:** `git merge origin/b/results origin/c/generate-api` locally, play the cube scene end to end on a phone together.

## Step 2: all 8 scenes (3:00–4:30)

- [ ] Fill `scenes.ts` from section 5 of the notes (narration + questions, Turkish, as written). The therapist checks them
- [ ] `imageInstruction` per scene in English, together with Dev C (e.g. horse: "add the horse the user describes into the garden, keep the cube and everything else")

## Step 3: polish (4:30–5:30)

- [ ] Refresh mid-story resumes from the saved `Journey`
- [ ] Preload the next base image; progress indicator (8 dots); a back button that only lets you re-read, not regenerate

## Done when

You can play all 8 scenes on a real phone, each ending with your own image, and land on `/result` with the full `Journey` saved.

## Claude Code

Start with: "Read the design doc, docs/WORKPLAN.md and docs/workflows/DEV-A.md, then use writing-plans for step 0 and 1."
