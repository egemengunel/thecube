# Work plan: 3 developers, ~6 hours

Design (read first): [superpowers/specs/2026-12-06-kup-testi-design.md](superpowers/specs/2026-12-06-kup-testi-design.md). It has the flow, the shared contract (types + API) and the safety/budget rules.

## Branches

| Branch | Owner | Checklist |
|---|---|---|
| `a/play-flow` | Dev A: skeleton, scene content, play flow | `docs/workflows/DEV-A.md` |
| `b/results` | Dev B: landing, story recap + analysis page, style, Vercel | `docs/workflows/DEV-B.md` |
| `c/generate-api` | Dev C: `/api/scene`, `/api/analysis`, fal, safety, caps | `docs/workflows/DEV-C.md` |

**Nobody works on `main`.** Everything is merged into `main` at the end.

How the skeleton reaches everyone without touching `main`:
1. Dev A builds the Next.js skeleton + contract on `a/play-flow` and pushes it (~0:45).
2. Dev B and Dev C pull it into their branch **once**: `git fetch && git merge origin/a/play-flow`
3. After that, each works only in their own files (see ownership below). If you need someone else's latest work, merge their branch into yours. Don't copy files.

## Ownership (so merges don't conflict)

| Dev A | Dev B | Dev C |
|---|---|---|
| `src/app/play/**`, `src/components/flow/**`, `src/content/**`, `src/lib/journey.ts`, project config (`package.json`, `next.config.*`, `tsconfig.json`) | `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, Tailwind config, `src/app/result/**`, `src/components/result/**` | `src/app/api/**`, `src/lib/ai/**`, `public/scenes/**` |

Need a new package? Tell Dev A, who owns `package.json` (avoids lockfile conflicts), or add it and say so in the team chat.

## Timeline

| Time | Dev A | Dev B | Dev C |
|---|---|---|---|
| 0:00–0:45 | Skeleton + contract on `a/play-flow` | Vercel project, style tokens | fal key, spike: base image → edit chain (desert → +cube → +horse) |
| 0:45–3:00 | Play flow with the cube scene + stub API | Landing + result page with fake data | `/api/scene` for real (LLM → image edit) |
| **3:00 checkpoint** | **Merge `c` and `b` into `a` locally, play the cube scene end to end on a phone** | | |
| 3:00–4:30 | All 8 scenes' text from the therapist notes | Story recap (8 images), analysis display, distress message | `/api/analysis` with the therapist's prompt, caps, base images in |
| 4:30–5:30 | Waiting/transition polish, errors + retry | Share + download, closing notes | Hardening, logging spend |
| 5:30–6:00 | **Merge into `main`: A → B → C, via PRs. Deploy. Playtest with the therapist. Bug fixes only.** | | |

## Non-technical teammates

- **Art director (Person 4):** the 8 **base scene images** (9:16, no objects yet, style from the notes), delivered to Dev C by ~2:30. Also tests which words make good edits.
- **Therapist (Person 5):** writes the **therapist agent's system prompt** (how to read each scene, tone, what never to say, distress handling) from section 6 of the notes, by ~3:30, delivered to Dev C. Checks the scene questions Dev A uses. Tests analysis output from 4:30.

## Rules

- Small commits, push often to your own branch.
- The contract (types + API shapes in the design doc) only changes after a message in the team chat.
- Nobody calls fal from the browser. `FAL_KEY` lives only in `.env.local` and Vercel env.
