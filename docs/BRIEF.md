# The Cube (Küp Testi) — Project Brief

> **Decisions changed on 2026-12-06:** free-text answers, one AI image per scene, a therapist AI agent at the end. The current design is [superpowers/specs/2026-12-06-kup-testi-design.md](superpowers/specs/2026-12-06-kup-testi-design.md); where this brief disagrees, the design wins.

Distilled from the therapist session notes in [content/kup-testi-oturum-gecmisi.md](content/kup-testi-oturum-gecmisi.md). That file is the **content source of truth** (Turkish narration + interpretations). This file is the engineering summary.

## What it is

An interactive, guided-imagination "personality game" based on *The Cube: Keep the Secret* (Gottlieb & Pešić, 1995), merged with parts of the "Walk in the Woods" test. The user imagines a scene step by step, answers questions about what they pictured, and at the end gets a reflective, therapist-written interpretation.

The source notes were written for an Instagram Reel; we're turning the same flow into a web app.

## Non-negotiables (from the therapist)

- **Not a scientific test.** Frame it as a self-reflection imagination game, everywhere (landing, results, share).
- **Interpretations are questions, not verdicts.** Every section ends with a reflective question. Tone is soft, non-diagnostic.
- **Closing note must appear:** if an image stirred something, talking to a professional can help.
- **Don't show the objects before the user imagines them.** The core idea: the user draws the cube in their own head first; visuals/meaning are revealed only afterwards.
- **Sensitive section:** the waterfall = desire / sexual energy. Use soft language in the main UI ("arzu, tutku, yaşam enerjisi"); be careful with share cards.
- Origin claims ("Sufi tradition", "East-European coffeehouses") are only "rivayete göre" (reportedly).
- Content language: **Turkish**.

## The flow (8 scenes, in order)

| # | Scene | What it reads | Questions (structured answers) |
|---|---|---|---|
| 1 | Beyaz oda (white room, no door/window) | Uncertainty & boundaries | bright/dim/cold; feeling (calm/trapped); how you exit (door appeared / broke wall / someone helped / took long) |
| 2 | Çöl (desert) | Worldview | sand/sky/temperature mood (golden-warm / scorching / night-starry / grey-empty); alone or with someone |
| 3 | Küp (cube) — **core** | Self | size (big/small); material (glass/stone-metal/wood/light/mirror); surface (smooth/rough); colour (warm/cool/black/white); inside (empty/full); position (on sand/buried/floating) |
| 4 | Şelale (waterfall) | Desire / passion | height; width; flow (roaring/trickle/drying); clarity (clear/murky); approach (watch/touch/get wet) |
| 5 | Bahçe (garden) | Goals & boundaries | size (vast/small/no edge); fence (none/low/high wall/barbed/wood/stone/broken); gate (open/closed/locked/none); upkeep (tidy/wild); flowers (many-colourful/few-faded) |
| 6 | At (horse) | Partner & relationship | colour (brown/black/white/grey-spotted); doing (grazing/running/approaching); saddle/bridle or bare; inside or outside the fence |
| 7 | Fırtına (storm) | Fears & challenges | type (sand/rain/thunder/wind); distance (horizon/overhead); what it touches (cube/garden/horse); your reaction (shelter/ride away/stay); horse's reaction (stays/runs) |
| 8 | Çölün bitişi (end of desert) | Future | what you see (sea/city/greenery/empty horizon); walk toward it or stop |

Each answer option maps 1:1 to an interpretation snippet already written in section 6 of the source notes, so **results can be fully deterministic (no AI required for the MVP)**. Each scene has a closing reflective question.

## Decisions

- **AI-first on fal.ai**, ~$100 of partner credits. Proposed (not yet confirmed by the team):
  - **Stack:** Next.js (App Router) + Tailwind on Vercel. `@fal-ai/client` called **only from our own server route** (`/api/generate`) with a fixed model + prompt template. Don't expose fal's generic `@fal-ai/server-proxy`: it lets any browser spend our credits on any model.
  - **Result image:** one "your world" image per finished test (cube + garden + horse + storm + horizon built from the answers), 9:16. Prototype with `fal-ai/flux/schnell` (~$0.003/MP), ship with `fal-ai/nano-banana-2` (~$0.08/image ≈ 1,250 results) or `fal-ai/flux/dev` (~$0.025/MP) depending on quality.
  - **Cache by answer hash** (Vercel Blob/KV) so identical answer sets never cost twice; per-session cap (e.g. 1 generation + 1 retry).
  - **Scene backgrounds** (empty white room, empty desert, etc.) are pre-generated once and committed as static assets. No runtime cost, and no objects shown before the user imagines them.
  - **Personalised text:** the therapist's interpretations are the base text; an optional LLM pass (fal's LLM endpoint, to be confirmed) only stitches/personalises them and never invents new meanings.
  - Prices from fal's pricing page (Dec 2026); re-check with fal's pricing endpoint before launch.

## Proposed split (3 devs, ~6h)

0. **Contract first (~30 min, one person):** Next.js scaffold + `content/scenes.ts` types (scene → questions → options → interpretation snippet, Turkish) + `Answers` type. Everyone branches from this.
1. **Dev A: content + question flow.** Transcribe all 8 scenes from the therapist notes into `content/scenes.ts`; build the step-by-step question UI over the static backgrounds.
2. **Dev B: results page.** Render interpretations per answer + reflective questions + the closing professional-help note; share link with answers encoded in the URL ("play it with a friend").
3. **Dev C: AI pipeline.** `/api/generate`: prompt builder from answers, fal call, caching, budget caps, loading/reveal state; pre-generate the scene backgrounds.

## Non-technical roles (2 people)

**Person 4: art direction + image generation (fal playground, no code)**
- Hour 0–1: style guide. Lock the look from the base prompt in the notes (surreal minimalist desert at dusk, pastel, film grain, 9:16, no text). Try schnell / flux dev / nano-banana-2 side by side and pick a model.
- Hour 1–3: generate the **8 empty scene backgrounds** (white room, desert, waterfall area, garden, etc., with **no object visible**, only light, shadow or a trace). Deliver: `public/scenes/<scene-id>.webp` + the exact prompt used.
- Hour 3–5: write and test the **result-image prompt template** with placeholders (`{cube_material}`, `{horse_color}`, …). Try 10–15 answer combinations, note which words work. Hand the template to Dev C.
- Owns the exploration budget: **max ~$25** of the $100 in the playground; the rest is reserved for real users.

**Person 5: content + experience (spreadsheet + phone). This is the team's therapist**, so they own and sign off on all readings and sensitive wording.
- Hour 0–2: turn the therapist notes into the **content sheet**: one row per option → `scene | question | option label (TR) | interpretation (TR) | image keyword (EN)`. Dev A imports it. Check sensitive wording (waterfall) with the therapist.
- Hour 2–4: write the remaining copy: landing page, "not a scientific test" note, loading texts, share text, closing professional-help note.
- Hour 4–6: **playtesting** on real phones with people outside the team, list of bugs/confusions. Prepare the demo + launch reel (the original Instagram concept now points to the app).

Hand-off formats: a shared Google Sheet for content, a shared folder for images + prompts. Developers pull from these; non-technical people never need to touch the repo.

## Open product questions (to settle in Q&A)

- Answer input: multiple-choice only, or also free text (then AI interprets)?
- What exactly gets generated: the user's cube/garden/horse image from their answers, a personalised written reading, both?
- Accounts / saving results, or fully anonymous?
- Sharing: "play it with a friend" share link / Instagram-story card?
- "Keep the secret" mechanic — hide results unless the user chooses to reveal?
- Stack + hosting.
