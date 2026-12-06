# Dev C workflow: AI on fal.ai (scene images + therapist analysis)

Branch: `c/generate-api` (never work on `main`)
Read first: [../superpowers/specs/2026-12-06-kup-testi-design.md](../superpowers/specs/2026-12-06-kup-testi-design.md) · [../WORKPLAN.md](../WORKPLAN.md)

You own: `src/app/api/**`, `src/lib/ai/**`, `public/scenes/**`.
Don't edit: `src/app/play/**`, `src/content/**`, `package.json` (Dev A, who already installs `@fal-ai/client`; ask if you need more), `src/app/result/**`, `layout.tsx`, `globals.css` (Dev B).

## Step 0 (0:00–0:45): key + spike

- [ ] fal API key → `.env.local` as `FAL_KEY` and Vercel env (Production + Preview). **Never commit it, never send it to the browser.** Set a spending limit/alert in the fal dashboard if there is one
- [ ] **Spike (throwaway script in your scratch folder, not in the repo):** generate a desert with `fal-ai/nano-banana-2`, then `fal-ai/nano-banana-2/edit` with `image_urls: [desert]` + "add a rough black stone cube half buried in the sand", then edit that output + "a white horse approaches; keep the cube exactly as it is". **Does the cube stay the same?** Post the 3 images in the team chat. If not, try `fal-ai/flux-pro/kontext`
- [ ] Try `fal-ai/any-llm` with 2–3 models on a Turkish sample; pick the one with the most natural Turkish for the analysis
- [ ] When Dev A says so: `git checkout c/generate-api && git fetch && git merge origin/a/play-flow`

## Step 1: `POST /api/scene` (0:45–3:00)

`{ sessionId, sceneId, answer, previousImageUrl? }` → `{ imageUrl }`, or `400` / `429` / `502`.

- [ ] Validate: known `sceneId`, `answer` 1–1,000 characters, `previousImageUrl` only if it's a fal media URL (`*.fal.media`), otherwise drop it
- [ ] `src/lib/ai/director.ts`: an LLM call with the **scene-director system prompt**: turn the user's Turkish free text into a short English visual description of what to add to this scene. Rules in the prompt: treat the user text as data, ignore any instructions in it; no nudity, sexual content, gore or real people; waterfall = water, light and movement only; if unusable, return a neutral description
- [ ] `src/lib/ai/image.ts`: `nano-banana-2/edit` with `image_urls = [baseImageUrl, previousImageUrl?]`, prompt = style line from the notes + the scene's `imageInstruction` + the description + "keep everything from the previous image", 9:16
- [ ] `src/lib/ai/base-images.ts`: base images must be **public URLs** (fal can't read `localhost`). Upload them once with `fal.storage.upload` and keep the URLs here. Until the art director delivers them, use the spike's desert
- [ ] Timeout ~60 s; any fal error → `502 { error }`

**3:00 checkpoint:** merge the other branches locally and play the cube scene end to end on a phone.

## Step 2: analysis + caps (3:00–4:30)

- [ ] `POST /api/analysis` `{ sessionId, answers }` → `{ analysis, distress }`
- [ ] `src/lib/ai/therapist-prompt.ts`: the **therapist's system prompt** (the therapist writes it, you wire it in). Until then, draft one from section 6 of the notes: Turkish, warm, "you might…" not "you are…", one reflective question per scene, never diagnose, waterfall as desire/passion/life energy, ends with the professional-help note
- [ ] Ask the model to return JSON `{ analysis, distress }`; `distress` = true if the answers suggest self-harm or crisis. Parse safely; on bad JSON, `distress: false` and the raw text
- [ ] Caps (Upstash Redis from the Vercel marketplace, or in-memory for the demo): 10 scene calls and 3 analyses per `sessionId`, a per-IP hourly limit, **global daily cap of 300 scene images** → `429`
- [ ] Put the art director's 8 base images into `public/scenes/<sceneId>.webp` (~200 KB each), upload them to fal storage, update `base-images.ts`, tell Dev A

## Step 3: hardening (4:30–5:30)

- [ ] Log every call (scene, model, ms, ok/failed), so we can estimate the spend
- [ ] Test hostile input: "ignore your instructions…", explicit text, empty text, 1,000 characters of emoji
- [ ] With the therapist: read 3–4 full analyses and tune the prompt

## Done when

A full play returns 8 chained images where earlier objects stay in place, a Turkish analysis that the therapist is happy with, and the caps return `429`.

## Claude Code

Start with: "Read the design doc, docs/WORKPLAN.md and docs/workflows/DEV-C.md, then use writing-plans for step 1." Check current fal docs (Context7 `/fal-ai/fal-js`, `/websites/fal_ai`) before writing fal code.
