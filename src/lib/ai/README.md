# src/lib/ai (Dev C)

Server-only AI pipeline. Contract and flow: [docs/superpowers/specs/2026-12-06-dev-c-turn-api.md](../../../docs/superpowers/specs/2026-12-06-dev-c-turn-api.md).

| File | What |
|---|---|
| `config.ts` | Models, endpoints, image size, env |
| `scene-cards.ts` | Per scene: details, follow-ups (TR, verbatim), defaults, EN prompt template |
| `extract.ts` | LLM: transcript → details (`user` / `default` / `not_said`) + distress |
| `turn.ts` | Next follow-up, confirmation line |
| `prompt.ts` | Image prompt: style + template + references + continuity + safety |
| `image.ts` | Sunburst / Klein call on fal |
| `style.ts` | Image style (the reference photos) and the no-person rules |
| `video.ts` | Clip between two scene images: camera movement per scene, prompt, H3 Max call |
| `clip-request.ts` | Validation for `/api/clip` |
| `transcribe.ts` | Speech → text (Wizper) for `/api/transcribe`, with the silence-hallucination filter |
| `analysis.ts` | End reading: the therapist's Görev 2 command + bank + tables (`therapist-prompt.ts`) over script-8.2 scene data |
| `dedupe.ts` | One generation per `requestId`; aborts only when every waiting request is gone |
| `scene-refs.ts` | fal storage URLs of `public/scenes/*.webp` and the clips' opening frame (generated) |
| `distress.ts` | Keyword safety net under the LLM's distress reading |
| `limits.ts` | Caps (in-memory) |

## Regenerate the generated files

- Therapist changed `docs/content/gorev-2-*.md` → `npx tsx scripts/build-therapist-prompt.mts`
- Art director replaced `public/scenes/*.webp` → `node --env-file=.env.local --import tsx scripts/upload-scenes.mts`
