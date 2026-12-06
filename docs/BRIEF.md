# The Cube (Küp Testi) — Project Brief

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

- **AI-first.** Generation (images, etc.) runs on a partner platform's services, on ~$100 of credits they're providing. Design for a budget: cache generations, cap calls per session, keep keys server-side. (Platform name/API: TBD.)

## Open product questions (to settle in Q&A)

- Which partner platform/API, and which models (image, text, video?)
- Answer input: multiple-choice only, or also free text (then AI interprets)?
- What exactly gets generated: the user's cube/garden/horse image from their answers, a personalised written reading, both?
- Accounts / saving results, or fully anonymous?
- Sharing: "play it with a friend" share link / Instagram-story card?
- "Keep the secret" mechanic — hide results unless the user chooses to reveal?
- Stack + hosting.
