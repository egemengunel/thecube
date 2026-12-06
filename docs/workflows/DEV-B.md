# Dev B workflow: landing + results + sharing

Branch: `b/results` · Full plan: [../WORKPLAN.md](../WORKPLAN.md) · Content: [../content/kup-testi-oturum-gecmisi.md](../content/kup-testi-oturum-gecmisi.md)

You own: `src/app/page.tsx` (landing), `src/app/result/**`, `src/components/result/**`, plus the global styles (`src/app/globals.css`, Tailwind config) in step 0.
Don't edit: `src/app/play/**`, `src/content/**`, `src/app/api/**`, `src/lib/ai/**` (ask A or C).

## Step 0 (0:00–0:45, while Dev A builds the base)

- [ ] Create the Vercel project from the GitHub repo, add the team, turn on preview deploys per PR
- [ ] Decide the base look with Person 4: 2 fonts (one serif for narration), the pastel dusk palette, 9:16 mobile-first layout. Write them down as Tailwind theme tokens
- [ ] When the base is on `main`: `git checkout b/results && git merge main`, apply the tokens in `globals.css`

## Step 1: landing + results with the cube scene (0:45–3:00)

Landing `/`:
- [ ] Title, one line on what it is ("1995'te çıkan bir kitabın hayal oyunu"), and the framing: **a self-reflection game, not a scientific test**
- [ ] "Başla" → `/play`

Results `/result?a=…`:
- [ ] `decodeAnswers(searchParams.a)`, empty or invalid → friendly message + link to `/play`
- [ ] Top: the generated image. Call `POST /api/generate` with `{ answers }`; while waiting show a loading state ("Küpün şekilleniyor…"); on error show the result without the image + a retry button
- [ ] The intro note from section 6 of the notes ("Aşağıdakileri hüküm olarak değil, kendine sorabileceğin sorular olarak oku…")
- [ ] For each answered scene: title + theme, the chosen option's `reading` per question, the `reflection` question in italics
- [ ] Always at the bottom: the closing note ("Hayalinin ne anlattığını en iyi sen bilirsin… bir uzmanla konuşmak da iyi gelebilir.") + the "bilimsel bir test değil" line

**3:00 checkpoint:** merge into `main`, play the cube scene end to end together on a phone.

## Step 2: reveal + sharing (3:00–4:30)

- [ ] Reveal: image fades in first, readings appear scene by scene as you scroll ("the cube appears for the first time")
- [ ] Share button: `navigator.share` with fallback to copy link. Text from Person 5
- [ ] "Bir arkadaşına oynat" button: shares the **landing page** link, not your answers (keep the secret)
- [ ] The waterfall section: soft wording in the UI as agreed with the therapist

## Step 3: polish (4:30–5:30)

- [ ] Open Graph tags so shared links look good (static OG image from Person 4 is fine)
- [ ] Check the result page on a small phone and a desktop

## Done when

Opening a `/result?a=…` link on another phone shows the same readings and image.

## Claude Code tips

- Start with: "Read docs/WORKPLAN.md and docs/workflows/DEV-B.md, then use writing-plans for step 1."
- Until C's API is real, it returns a placeholder image, so build against that.
