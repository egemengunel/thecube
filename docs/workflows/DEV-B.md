# Dev B workflow: landing + result (story + analysis) + style + Vercel

Branch: `b/results` (never work on `main`)
Read first: [../superpowers/specs/2026-12-06-kup-testi-design.md](../superpowers/specs/2026-12-06-kup-testi-design.md) · [../WORKPLAN.md](../WORKPLAN.md)

You own: `src/app/page.tsx` (landing), `src/app/layout.tsx`, `src/app/globals.css`, Tailwind config, `src/app/result/**`, `src/components/result/**`.
Don't edit: `src/app/play/**`, `src/content/**`, `package.json` (Dev A), `src/app/api/**`, `src/lib/ai/**`, `public/scenes/**` (Dev C).

## Step 0 (0:00–0:45, while Dev A builds the skeleton)

- [ ] Vercel project from the GitHub repo, add the team, preview deploys for every branch
- [ ] With the art director: 2 fonts (a serif for the narration), the pastel dusk palette, 9:16 mobile-first layout. Note them as Tailwind theme tokens
- [ ] When Dev A says so: `git checkout b/results && git fetch && git merge origin/a/play-flow`, then apply the tokens in `globals.css` / `layout.tsx`

## Step 1: landing + result with fake data (0:45–3:00)

Landing `/`:
- [ ] Title, one line ("1995'te çıkan bir kitabın hayal oyunu"), the framing: **a self-reflection game, not a scientific test**, roughly how long it takes (~10 min), "Başla" → `/play`

Result `/result`:
- [ ] Read the `Journey` with `loadJourney()` (Dev A's `src/lib/journey.ts`). Empty → friendly message + link to `/play`
- [ ] Build it first with a hard-coded fake `Journey` (8 images = base images, 8 sample answers)

**3:00 checkpoint:** merge the other branches locally and play the cube scene end to end on a phone.

## Step 2: story recap + analysis (3:00–4:30)

- [ ] **Story recap:** the user's 8 images as a swipeable storybook, each with the scene title and their own words underneath
- [ ] **Analysis:** `POST /api/analysis` with `{ sessionId, answers }`. While waiting: "Terapistin cevaplarını okuyor…". Show the Turkish text with nice typography (headings per scene if the text has them)
- [ ] **If `distress: true`:** before the analysis, a calm support box: you're not alone, talking to someone helps, in an emergency call 112. Wording from the therapist
- [ ] Always at the bottom: "Bu bilimsel bir test değil, bir hayal oyunu." + the closing note ("Hayalinin ne anlattığını en iyi sen bilirsin… bir uzmanla konuşmak da iyi gelebilir.")
- [ ] Analysis error → retry button; the story recap still works

## Step 3: sharing + polish (4:30–5:30)

- [ ] "Bir arkadaşına oynat": `navigator.share` (fallback: copy link) to the **landing page**. Never share the answers
- [ ] Download a single image or the final world image
- [ ] Open Graph tags + a static share image from the art director
- [ ] Check on a small phone and a desktop

## Done when

After playing all 8 scenes, `/result` shows the story, the analysis (or the support box first if needed), the closing notes and sharing.

## Claude Code

Start with: "Read the design doc, docs/WORKPLAN.md and docs/workflows/DEV-B.md, then use writing-plans for steps 0 and 1."
