# Work plan: 3 developers, ~6 hours

Goal: a deployed, playable Küp Testi on Vercel. The user answers 8 scenes, sees the therapist's readings and an AI-generated "your world" image, and can share the result.

Assumptions (change them here if the team decides otherwise):
- Answers are **multiple choice** (one option per question). No free text in the MVP.
- Readings come **straight from the therapist's text**. An AI-personalised summary is a stretch goal.
- No accounts. Answers live in the URL.

## The shared contract (agree on this first, then don't change it without telling the others)

```ts
// src/content/types.ts
export type SceneId =
  | "room" | "desert" | "cube" | "waterfall"
  | "garden" | "horse" | "storm" | "horizon";

export type Option = {
  id: string;            // e.g. "glass"  (stable, used in URLs + prompts)
  label: string;         // TR, shown on the button
  reading: string;       // TR, the therapist's interpretation for this option
  imageKeyword?: string; // EN, used in the result-image prompt
};

export type Question = {
  id: string;            // e.g. "material"
  prompt: string;        // TR, "Neyden yapılmış?"
  options: Option[];
};

export type Scene = {
  id: SceneId;
  title: string;         // TR, "Küp"
  narration: string;     // TR, the guided-imagination text
  theme: string;         // TR, "Benlik"
  intro: string;         // TR, short framing of what the scene reads
  reflection: string;    // TR, the closing reflective question
  background: string;    // "/scenes/cube.webp"
  questions: Question[];
};

// answers["cube"]["material"] === "glass"
export type Answers = Partial<Record<SceneId, Record<string, string>>>;
```

API, `POST /api/generate`
- Request: `{ answers: Answers }`
- Response: `{ imageUrl: string, cached: boolean }`, or `{ error: string }` with 429 when the cap is hit.

URLs
- `/` landing → `/play` question flow → `/result?a=<encoded answers>` results.
- `encodeAnswers(answers) → string` and `decodeAnswers(string) → Answers` live in `src/lib/answers.ts`.

## Hour 0 (~30–45 min, Dev A while B and C set up accounts)

Dev A creates the base and pushes it to `main`; everyone branches from it after that:
- Next.js (App Router, TypeScript) + Tailwind, deployed to Vercel with preview deploys per PR.
- `src/content/types.ts` (above), `src/content/scenes.ts` with **one complete scene (cube)** as the example + stubs for the other 7.
- `src/lib/answers.ts` with encode/decode.
- Empty pages: `/`, `/play`, `/result`, and the `/api/generate` route returning a placeholder image.

Meanwhile:
- **Dev B:** sets up the Vercel project + team access, and the base visual style (fonts, colours, 9:16 mobile-first layout) in `src/app/globals.css` + `tailwind` config.
- **Dev C:** gets the fal API key into Vercel env (`FAL_KEY`), sets up Vercel Blob/KV for caching, tries one fal call locally.

## Ownership (each dev owns these files, so nobody steps on anybody)

| | Dev A: flow + content | Dev B: results + sharing | Dev C: AI + images |
|---|---|---|---|
| Owns | `src/app/play/**`, `src/content/**`, `src/components/flow/**` | `src/app/page.tsx` (landing), `src/app/result/**`, `src/components/result/**` | `src/app/api/generate/**`, `src/lib/ai/**`, `public/scenes/**` |
| Builds | Step-by-step scene screens: background → narration (fades in) → questions one by one → next scene. Progress indicator, back button, answers kept in state then sent to `/result`. | Landing page with the "not a scientific test" framing. Results: the generated image reveal, then per scene the theme, the chosen option's reading and the reflection question, then the closing professional-help note. Share button (Web Share API + copy link), "play it with a friend". | Prompt builder `answers → prompt` from the art director's template. fal call (`@fal-ai/client`, server only). Cache by answer hash. Cap per session/IP. Loading state contract for B. Imports the 8 backgrounds from the art director. |
| Input from non-technical team | Content sheet (Person 5) → paste into `scenes.ts` | Copy: landing, disclaimer, share text (Person 5) | Backgrounds + prompt template (Person 4) |
| Done when | You can tap through all 8 scenes on a phone and land on `/result` with every answer in the URL | Opening a `/result?a=…` link on another phone shows the same readings and image | The same answers return the cached image instantly; a new set returns a fresh image in < 20 s; the cap returns 429 |

## Timeline

| Time | Dev A | Dev B | Dev C |
|---|---|---|---|
| 0:00–0:45 | Base repo + contract | Vercel + styles | fal key, cache, first call |
| 0:45–3:00 | Question flow with the cube scene | Landing + results using the cube scene | `/api/generate` working with schnell + placeholder prompt |
| **3:00 checkpoint** | **Merge everything. Play the cube scene end to end on a phone.** | | |
| 3:00–4:30 | Import all 8 scenes from the content sheet | Reveal animation, share, closing note | Real prompt template, cache, caps, switch to the chosen model |
| 4:30–5:30 | Polish transitions, back button, edge cases | Share card / OG image for links | Backgrounds in, error + retry states |
| 5:30–6:00 | **Freeze. Playtesting (Person 5), only fix bugs, deploy.** | | |

## Rules for working together

- Branch per task: `a/play-flow`, `b/results`, `c/generate-api`. Small PRs into `main`; the other two get a quick look, nobody blocks for more than 10 min.
- The contract (`types.ts`, `answers.ts`, the API shape) only changes with a message in the team chat.
- Content changes go through the Google Sheet, not straight into the code, so the therapist can review them.
- Nobody calls fal from the browser. The key lives only in Vercel env.

## Still to decide (doesn't block hour 0)

- AI-personalised summary on top of the readings: stretch goal, or skip?
- Who owns the fal and Vercel accounts, and the domain?
- Is the result image shown for the waterfall answers too, or do we keep that section out of the image (it's the sensitive one)?
