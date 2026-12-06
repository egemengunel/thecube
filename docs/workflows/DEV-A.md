# Dev A workflow: base project + question flow + content

Branch: `a/play-flow` · Full plan: [../WORKPLAN.md](../WORKPLAN.md) · Content: [../content/kup-testi-oturum-gecmisi.md](../content/kup-testi-oturum-gecmisi.md)

You own: `src/app/play/**`, `src/content/**`, `src/components/flow/**`, plus the hour-0 base.
Don't edit: `src/app/result/**`, `src/app/page.tsx`, `src/app/api/**`, `src/lib/ai/**` (ask B or C).

## Step 0: the base (0:00–0:45). Everyone is waiting on this.

Do this on `main` directly (the only time anyone pushes to main), or a quick PR merged right away.

- [ ] `npx create-next-app@latest . --ts --tailwind --app --src-dir --eslint --use-npm` (keep `docs/`, `.claude/`, `CLAUDE.md`, `README.md`)
- [ ] `src/content/types.ts`: copy the contract from WORKPLAN.md exactly
- [ ] `src/content/scenes.ts`: `export const scenes: Scene[]`, the **cube** scene complete (all 6 questions, options and readings from section 6.3 of the notes), the other 7 as stubs with `id`, `title` and empty `questions`
- [ ] `src/lib/answers.ts`: `encodeAnswers(answers): string` (JSON → base64url) and `decodeAnswers(s): Answers` (returns `{}` on bad input)
- [ ] Empty pages `/`, `/play`, `/result` and `src/app/api/generate/route.ts` returning `{ imageUrl: "/placeholder.webp", cached: false }`
- [ ] `npm run build` passes → push → tell the team "base is on main, pull and branch"

Then: `git checkout a/play-flow && git merge main`

## Step 1: question flow with the cube scene (0:45–3:00)

- [ ] `/play` keeps `answers` + current scene/question index in state (`useReducer`)
- [ ] Per scene: full-screen background (`scene.background`) → narration fades in line by line → "Devam" → questions one at a time, options as big tappable buttons
- [ ] **Never show the object** (no cube image or icon) during questions; only the background
- [ ] Progress indicator (8 dots), back button that keeps previous answers
- [ ] After the last scene: `router.push("/result?a=" + encodeAnswers(answers))`
- [ ] Mobile first (375px wide), works one-handed

**3:00 checkpoint:** merge into `main`, play the cube scene end to end together on a phone.

## Step 2: all 8 scenes (3:00–4:30)

- [ ] Import the rest from the content sheet (Person 5). If a reading is missing, leave `reading: "TODO"` and tell Person 5; don't write interpretations yourself
- [ ] Option `id`s are stable lowercase English (`glass`, `buried`, `brown`): C uses them in prompts and B in URLs
- [ ] Use Person 4's backgrounds once they land in `public/scenes/` (C adds them)

## Step 3: polish (4:30–5:30)

- [ ] Scene transitions (fade/slow zoom), preload the next background
- [ ] Refresh mid-flow doesn't lose progress (`sessionStorage`)
- [ ] Opening message: "Düşünme. Aklına ilk gelen görüntüyü tut."

## Done when

You can tap through all 8 scenes on a real phone and land on `/result` with every answer in the URL.

## Claude Code tips

- Start with: "Read docs/WORKPLAN.md and docs/workflows/DEV-A.md, then use writing-plans for step 1."
- Small PRs into `main`; ask B or C for a 5-minute look.
