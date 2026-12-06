# Dev A: skeleton + scene content + play flow. Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Next.js app on `a/play-flow` where a user goes through all 8 scenes, writes free text per scene, sees a (stubbed) generated image per scene, and lands on `/result` with the full `Journey` saved.

**Architecture:** Next.js App Router + TypeScript + Tailwind. Scene content is static data in `src/content/scenes.ts`. The play flow is a pure reducer (`src/components/flow/flowReducer.ts`) driven by a client component. State persists in `sessionStorage` via `src/lib/journey.ts`. `/api/scene` and `/api/analysis` are stubs that honour the design's contract; Dev C replaces their internals.

**Tech Stack:** Next.js (latest, App Router), React, TypeScript, Tailwind, Vitest, `@fal-ai/client` (installed only, used by Dev C).

**Spec:** [../specs/2026-12-06-kup-testi-design.md](../specs/2026-12-06-kup-testi-design.md) · checklist [../../workflows/DEV-A.md](../../workflows/DEV-A.md)

## Global Constraints

- Work only on `a/play-flow`; touch only Dev A's files (see WORKPLAN.md ownership), plus the stub routes and `public/placeholder-scene.svg` in Task 4/5.
- All user-facing copy Turkish, taken verbatim from section 5 of `docs/content/kup-testi-oturum-gecmisi.md`. Never invent interpretations.
- Framing: a small **self-reflection research project**, never a game, never a scientific/diagnostic test.
- Contract types exactly as in the spec (`SceneId`, `Scene`, `Journey`). API: `POST /api/scene {sessionId, sceneId, answer, previousImageUrl?} → {imageUrl}`; `POST /api/analysis {sessionId, answers} → {analysis, distress}`.
- `answer`: 1–1,000 characters after trim.
- Scene order: `room, desert, cube, waterfall, garden, horse, storm, horizon`.
- Mobile first, 9:16 visual area.

## Review Focus

1. Refreshing `/play` mid-story: should resume at the same scene with earlier answers/images, not restart. → Task 2 test `loadJourney round-trips` + Task 5 resume.
2. Corrupt or missing `sessionStorage` data: `loadJourney()` returns `null`, never throws. → Task 2 test.
3. Image generation fails twice: the story continues with the base image instead of blocking. → Task 5 reducer test `generation failure after retry continues`.
4. Empty / whitespace-only / >1,000-char answers: submit disabled; API returns 400. → Task 4 + Task 5 tests.
5. Base image file missing (Dev C hasn't delivered yet): a placeholder shows instead of a broken image. → Task 5 `SceneImage` fallback.

---

### Task 1: Scaffold Next.js + Vitest

**Files:** whole project config (`package.json`, `tsconfig.json`, `next.config.ts`, `src/app/**` defaults, `vitest.config.ts`).

- [ ] **Step 1:** Scaffold into the scratchpad (create-next-app refuses a non-empty folder): `npx create-next-app@latest <scratch>/app --ts --tailwind --app --src-dir --eslint --use-npm --no-turbopack --import-alias "@/*" --yes`
- [ ] **Step 2:** Copy everything except `.git`, `README.md` and `node_modules` into the repo root; merge `.gitignore`. Run `npm install`.
- [ ] **Step 3:** `npm i @fal-ai/client` and `npm i -D vitest`. Add `"test": "vitest run"`. `vitest.config.ts` with the `@/` alias → `src/`.
- [ ] **Step 4:** Verify: `npm run build` succeeds and `npm test` reports "no test files" (exit handled by `--passWithNoTests`).
- [ ] **Step 5:** Commit `chore: scaffold Next.js + vitest`.

### Task 2: Contract + journey helpers

**Files:** Create `src/content/types.ts`, `src/lib/journey.ts`, test `src/lib/journey.test.ts`.

**Interfaces (produces):**
- `types.ts`: `SceneId`, `SCENE_ORDER: SceneId[]`, `Scene`, `Journey` (exactly as the spec).
- `newJourney(): Journey` (random `sessionId`, empty `answers`/`images`)
- `loadJourney(storage?: Storage): Journey | null`
- `saveJourney(j: Journey, storage?: Storage): void` (key `"kup.journey"`)
- `withAnswer(j, sceneId, answer): Journey`, `withImage(j, sceneId, url): Journey` (immutable)
- `currentSceneIndex(j): number` (= count of answered scenes in `SCENE_ORDER` order, 8 when complete), `isComplete(j): boolean`

- [ ] **Step 1: Failing tests:** `newJourney` has a non-empty sessionId and empty maps; `loadJourney round-trips` what `saveJourney` saved (use an in-memory `Storage` fake); `loadJourney` returns `null` for missing key, `"not json"`, and `{"foo":1}`; `withAnswer` doesn't mutate its input; `currentSceneIndex` is 0 → 2 after answering room+desert → 8 and `isComplete` true after all 8.
- [ ] **Step 2:** `npm test` → FAIL (module not found).
- [ ] **Step 3:** Implement. `loadJourney` validates shape (string `sessionId`, object `answers`, object `images`) and swallows `JSON.parse` errors.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: shared contract and journey helpers`.

### Task 3: All 8 scenes' content

**Files:** Create `src/content/scenes.ts`, test `src/content/scenes.test.ts`.

**Interfaces:** Consumes `Scene`, `SCENE_ORDER`. Produces `scenes: Scene[]`, `getScene(id: SceneId): Scene`.

- [ ] **Step 1: Failing tests:** `scenes.map(s => s.id)` equals `SCENE_ORDER`; every scene has non-empty `title`, `narration`, ≥1 question each ending in `?`, `baseImage === "/scenes/<id>.webp"`, non-empty English `imageInstruction`; `getScene("cube").title === "Küp"`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Fill from section 5 of the notes: statements → `narration` (lines joined with `\n`), question sentences → `questions` (split compound lines like "Ne kadar yüksek? Ne kadar geniş?" into separate entries). Titles: Beyaz Oda, Çöl, Küp, Şelale, Bahçe, At, Fırtına, Çölün Bitişi. The closing "Gördüklerini aklında tut." goes at the end of `horizon.narration`. `imageInstruction` per scene, e.g. cube: `"Add the cube the person describes into this desert. Keep the scene's light and style."`; horse onward: append `"Keep every object from the previous image exactly as it is."`
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: scene content for all 8 scenes`.

### Task 4: Stub API routes (contract only)

**Files:** Create `src/app/api/scene/route.ts`, `src/app/api/analysis/route.ts`, `src/lib/validate.ts`, test `src/lib/validate.test.ts`.

**Interfaces:** Produces `parseSceneRequest(body: unknown): { ok: true; value: {sessionId; sceneId; answer; previousImageUrl?} } | { ok: false; error: string }` and `parseAnalysisRequest(body: unknown)` (same shape). Dev C reuses these.

- [ ] **Step 1: Failing tests:** valid body passes (answer trimmed); unknown `sceneId`, empty/whitespace answer, 1,001-char answer, missing `sessionId` each fail; `previousImageUrl` not a string is dropped.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement validators; routes return `400 {error}` on bad input. Stub scene route waits 2 s then returns `{ imageUrl: getScene(sceneId).baseImage }`; stub analysis returns `{ analysis: "(örnek analiz)…", distress: false }`. Top comment: `// STUB — Dev C replaces the body, keep the contract.`
- [ ] **Step 4:** `npm test` → PASS; `curl -X POST localhost:3000/api/scene -d '{}'` → 400.
- [ ] **Step 5:** Commit `feat: stub scene and analysis routes with validation`.

### Task 5: The /play flow

**Files:** Create `src/components/flow/flowReducer.ts` (+ `.test.ts`), `src/components/flow/PlayScreen.tsx`, `SceneImage.tsx`, `AnswerBox.tsx`, `src/app/play/page.tsx`, `public/placeholder-scene.svg`.

**Interfaces:** Consumes Task 2–4. Produces nothing for others except the saved `Journey` and navigation to `/result`.

Phases per scene: `intro` (only before scene 1) → `narration` → `writing` → `generating` → `reveal` → next scene's `narration`, or `done` after scene 8.

- [ ] **Step 1: Failing reducer tests:** start → `intro`; `BEGIN` → `narration` of room; `NARRATION_DONE` → `writing`; `SUBMIT` with text → `generating` and answer stored; `IMAGE_READY` → `reveal`, image stored; `NEXT` from scene 8 reveal → `done`; `IMAGE_FAILED` once → `writing`-retry state with `retryable: true`; `IMAGE_FAILED` twice → `reveal` with the base image (**generation failure after retry continues**); initialising from a journey with 3 answers resumes at scene index 3 `narration`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement the reducer, then the UI:
  - `PlayScreen` (client): `useReducer`, saves the journey on every change, calls `POST /api/scene` on `generating` with `previousImageUrl` = last scene's image, `router.push("/result")` on `done`.
  - `SceneImage`: full-bleed 9:16 image, crossfade when `src` changes, falls back to `/placeholder-scene.svg` on error.
  - Narration lines fade in one by one; then questions; then `AnswerBox` (textarea, counter `n/1000`, "Devam" disabled when trimmed length is 0 or >1000).
  - Generating: soft pulse on the base image + "Dünyan şekilleniyor…".
  - Intro: "Bu küçük bir kendini keşfetme araştırması. Düşünme. Aklına ilk gelen görüntüyü yaz." + "Başla".
  - 8-dot progress indicator.
- [ ] **Step 4:** `npm test` → PASS; `npm run build` → OK.
- [ ] **Step 5:** Commit `feat: play flow for 8 scenes`.

### Task 6: Verify in the browser + push

- [ ] **Step 1:** `npm run dev`, open `/play` at 375×812. Play all 8 scenes; refresh in scene 4 and confirm it resumes; confirm `/result` is reached and `sessionStorage["kup.journey"]` has 8 answers + 8 images.
- [ ] **Step 2:** `git push`, tell B and C: "skeleton is on `a/play-flow`, run `git fetch && git merge origin/a/play-flow`".
