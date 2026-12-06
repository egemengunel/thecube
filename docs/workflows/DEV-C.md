# Dev C workflow: AI image generation (fal.ai)

Branch: `c/generate-api` · Full plan: [../WORKPLAN.md](../WORKPLAN.md) · Brief (budget, models): [../BRIEF.md](../BRIEF.md)

You own: `src/app/api/generate/**`, `src/lib/ai/**`, `public/scenes/**`.
Don't edit: `src/app/play/**`, `src/app/result/**`, `src/content/**` (ask A or B).

## Step 0 (0:00–0:45, while Dev A builds the base)

- [ ] Get the fal API key (partner credits). Put it in Vercel env as `FAL_KEY` (Production + Preview) and in your local `.env.local`. **Never commit it, never send it to the browser**
- [ ] Set a spending alert/limit in the fal dashboard if available
- [ ] Add Vercel Blob (image storage) + a KV store (Upstash Redis from the Vercel marketplace) for cache and rate limits
- [ ] One test call to `fal-ai/flux/schnell` from a local script to confirm the key works
- [ ] When the base is on `main`: `git checkout c/generate-api && git merge main`

## Step 1: `/api/generate` working (0:45–3:00)

Contract (don't change without telling the team): `POST { answers: Answers }` → `{ imageUrl, cached }`, or `429 { error }`.

- [ ] `npm i @fal-ai/client`, call it **only on the server** with a fixed model id. Don't add `@fal-ai/server-proxy` (any browser could spend our credits on any model)
- [ ] `src/lib/ai/prompt.ts`: `buildPrompt(answers): string`. Start with a placeholder template using the cube answers + the base style from the notes: `surreal minimalist desert at dusk, soft pastel light, fine sand texture, dreamlike, film grain, vertical 9:16, no text`
- [ ] Validate input: only known scene/question/option ids from `src/content/scenes.ts`, otherwise 400. Never put raw user text into the prompt
- [ ] `fal.subscribe(model, { input: { prompt, image_size: "portrait_16_9" } })`, timeout ~60 s
- [ ] Use `fal-ai/flux/schnell` while building (cheapest)

**3:00 checkpoint:** merge into `main`, play the cube scene end to end together on a phone.

## Step 2: real prompt, cache, budget (3:00–4:30)

- [ ] Cache key = hash of the **normalised** answers (sorted keys). Hit → return the stored URL, `cached: true`
- [ ] On miss: generate, copy the image to Vercel Blob (fal URLs expire), store the URL in KV
- [ ] Caps: 2 generations per IP per hour, plus a **global daily cap** (e.g. 300) so the $100 can't drain in one night. Over the cap → 429; B shows the result without the image
- [ ] Swap in Person 4's prompt template (placeholders filled from each option's `imageKeyword`)
- [ ] Switch to the model Person 4 picked (`fal-ai/nano-banana-2` ≈ $0.08/image or `fal-ai/flux/dev`). Check live prices first
- [ ] Ask the team: does the waterfall go into the image or not?

## Step 3: backgrounds + hardening (4:30–5:30)

- [ ] Put Person 4's 8 backgrounds into `public/scenes/<scene-id>.webp` (compress, ~200 KB each) and tell A
- [ ] Log each generation (time, cached or not, model) so we can see the spend
- [ ] Error paths: fal down, timeout, bad input, all return clean JSON

## Done when

The same answers return the cached image instantly, a new set returns a fresh image in under 20 s, and the cap returns 429.

## Claude Code tips

- Start with: "Read docs/WORKPLAN.md and docs/workflows/DEV-C.md, then use writing-plans for step 1."
- Before using a fal API, check the current docs (Context7 `/fal-ai/fal-js`); don't trust memory.
