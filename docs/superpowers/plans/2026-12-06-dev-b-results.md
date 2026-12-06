# Dev B: landing + result Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Landing page, and a `/result` page that shows the user's 8-scene story, the therapist analysis (with distress support box), closing notes and sharing.

**Architecture:** Next.js App Router, Tailwind. Pure logic lives in `src/components/result/logic.ts` (unit-tested with Vitest); components are thin and presentational. `/result` reads a `Journey` from `sessionStorage` via Dev A's `loadJourney()`; `?demo=1` uses a fake journey and a fake analysis so Dev B can work before Dev A/C land.

**Spec:** `docs/superpowers/specs/2026-12-06-kup-testi-design.md` · **Checklist:** `docs/workflows/DEV-B.md`

**Ownership:** only `src/app/page.tsx`, `layout.tsx`, `globals.css`, `src/app/result/**`, `src/components/result/**`. Temporary stubs `src/content/types.ts` and `src/lib/journey.ts` belong to Dev A: on merge, take Dev A's. Adding Vitest touches `package.json` (Dev A's): tell Dev A.

## File structure

| File | Responsibility |
|---|---|
| `src/components/result/logic.ts` | `splitParagraphs`, `hasStory`, `requestAnalysis`, `shareLanding` (pure/testable) |
| `src/components/result/logic.test.ts` | Tests for the above |
| `src/components/result/scenes-meta.ts` | Scene order + Turkish titles + demo journey |
| `src/components/result/StoryRecap.tsx` | Swipeable 8-card storybook, per-image download |
| `src/components/result/Analysis.tsx` | Loading / error+retry / text, renders `SupportBox` first when `distress` |
| `src/components/result/SupportBox.tsx` | Calm support message, 112 |
| `src/components/result/ClosingNotes.tsx` | Share button, "not scientific" + professional-help note |
| `src/app/result/page.tsx` | Loads journey, empty state, composes the above |
| `src/app/page.tsx`, `layout.tsx`, `globals.css` | Landing, fonts (Cormorant Garamond + Inter, latin-ext), dusk palette tokens |

## Task 1: Test tooling
- [ ] Add `vitest` (dev dep) and `"test": "vitest run"` script
- [ ] Verify `npm test` runs (no tests yet)

## Task 2: `splitParagraphs` (TDD)
- [ ] Failing tests: splits on blank lines, trims, drops empties, single paragraph
- [ ] Watch fail, implement minimal, watch pass

## Task 3: `hasStory` (TDD)
- [ ] Failing tests: `null` → false, no answers → false, only blank-string answers → false, one real answer → true
- [ ] Watch fail, implement, watch pass

## Task 4: `requestAnalysis` (TDD)
- [ ] Failing tests with a fake `fetch`: posts `{sessionId, answers}` to `/api/analysis`; returns `{analysis, distress}`; throws on non-OK; throws on malformed body (missing `analysis`)
- [ ] Watch fail, implement, watch pass

## Task 5: `shareLanding` (TDD)
- [ ] Failing tests: uses `navigator.share` with the landing URL only (never answers); falls back to clipboard and returns `"copied"`; returns `"cancelled"` when the user dismisses the share sheet (AbortError)
- [ ] Watch fail, implement, watch pass

## Task 6: Wire components to the logic
- [ ] `Analysis`, `ClosingNotes`, `result/page.tsx` use `requestAnalysis`, `shareLanding`, `splitParagraphs`, `hasStory`
- [ ] `npm test`, `npm run lint`, `npm run build` all pass

## Task 7: Verify in a browser
- [ ] `/` and `/result?demo=1` on a 375px viewport and desktop: layout, Turkish glyphs, swipe, retry state, distress state
- [ ] `/result` with empty sessionStorage shows the friendly empty state

## Still blocked on others
- Therapist: final wording of `SupportBox`
- Art director: fonts sign-off, share image (`/og.png`), base images
- Dev A: real `loadJourney()` + `/play`. Dev C: real `/api/analysis`
