# Dev C: AI pipeline and the new `/api/turn` (for Dev A and Dev B)

Date: 2026-12-06 · Branch: `c/generate-api` · Builds on [2026-12-06-kup-testi-design.md](2026-12-06-kup-testi-design.md), the therapist's [Görev 1 script](../../content/gorev-1-rehber-senaryosu.md) and her Görev 2 files ([sonuç anlatısı](../../content/gorev-2-sonuc-anlatisi.md), [yorum kütüphanesi](../../content/gorev-2-yorum-kutuphanesi.md)).

## What changed from the team design

- **Image model:** OpenAI **GPT Image 2.5 Sunburst** on fal at **medium** quality (~$0.035 per image with references, ~$0.30–0.60 per full play incl. corrections). **FLUX 3 Klein** (~$0.011/image) is available with `IMAGE_MODEL=klein` for testing the flow, but in a live test it copied the previous image instead of drawing the new scene. Replaces `nano-banana-2/edit`.
- **LLM:** fal's `openrouter/router` (`fal-ai/any-llm` is deprecated). Claude Haiku 4.5 for extraction/turns, Claude Sonnet 4.5 for the reading (verified live; `LLM_MODEL` / `ANALYSIS_MODEL` to change).
- **Follow-ups (script 1.2 rule 6 + "Takip"):** new `POST /api/turn` (below).
- **No person in any image** (team decision): each image is what the person sees from their own eyes; their actions become the camera's position ("seen by someone walking toward it"). The style follows the art director's photos (realistic, natural light), not the script's "painterly" line: `src/lib/ai/style.ts`. **Dev A:** `STYLE_PROMPT` / `IMAGE_SAFETY_RULES` in `src/content/scenes.ts` are no longer used (they still describe the silhouette); delete them or point them at `style.ts`.
- **Objects come only from the person's words:** the room is drawn empty; a bed (or anything else) appears only if the person says it is there, and then carries into the exit scene.
- **References per image:** `image_urls = [scene image (art direction), previous scene image]`. The prompt says the scene image gives light, palette and look only; anything not described is removed.
- **Base images** in `public/scenes/<sceneId>.webp`, 9:16, from the art director's 7 photos. Scenes whose object is the question show an object-free desert as backdrop (cube, horse, horizon), so the object is never shown before the person imagines it (script 1.1). The photos that already contain a white cube or a grey horse are **not used**: they would show the object early and pull every image toward that cube/horse. `exit` reuses the room.
- **Continuity (script 3.3):** the previous image carries sky/time of day and the horse; the prompt says so.

## `POST /api/scene` (contract unchanged, two additions)

- Honors `requestId`: the same request (refresh, React dev double-run) joins the running job or gets the finished image: never paid twice. Keyed on session + requestId + answer, so a reused id with a new answer generates fresh.
- Honors `request.signal`: generation is cancelled only when every waiting request has gone.
- **New response:** `{ "distress": "risk" }` (200, no `imageUrl`) when the answer signals risk (script 2.2). **Dev A:** stop the flow, no reading, show 112 / support. Until handled, the current flow treats it as a failed image.

## `POST /api/turn` (new, Dev A calls it)

Request:
```json
{ "sessionId": "…", "sceneId": "cube", "answer": "<the scene so far>", "followUpsAsked": ["cube.material"] }
```
- `answer`: everything in this scene so far, in order. Suggested format: `Soru: …\nCevap: …` lines.
- `followUpsAsked`: the `followUp.id`s already asked in this scene.

Response `200`:
```json
{
  "followUp": { "id": "cube.position", "text": "Nerede duruyor?" },
  "confirmation": "Yani taştan bir şey, benden büyük. Böyle mi?",
  "short": false,
  "distress": "none"
}
```
- `followUp`: ask this next (verbatim therapist wording), or `null` = move on (nothing missing, or 3 already asked).
- `confirmation`: the teyit line, only from the person's own words, in their order; `null` if nothing usable.
- `short`: the last answer was very short → offer the scene's `hint` (script 1.3).
- `distress`: `"none" | "mild" | "intense" | "risk"` (script 2.2). **mild** → `PHRASES.pause`, ask whether to continue. **intense** → stop, grounding close + `DISTRESS_CLOSING`. **risk** → stop now, no reading, 112 / `CRISIS_NOTE`.
- Errors: `400`, `429`, `502` → just move on without a follow-up. ~2–4 s per call.

### Suggested flow inside a scene (Dev A)

1. Narration → open question → answer → `/api/turn`.
2. While `followUp` is not null: ask it → answer → `/api/turn` (send its id in `followUpsAsked`).
3. Remaining fixed questions (the "always asked" ones, then the emotion question), `/api/turn` after each for `distress`.
4. Show `confirmation`; the person confirms or corrects.
5. `/api/scene` with the whole scene text → image → the existing one-time correction.

Follow-up ids and texts (about 20 lines, for voice clips): `src/lib/ai/scene-cards.ts`.

**Needs Dev A:** raise `MAX_ANSWER_LENGTH` (1000) to 2000 in `src/content/types.ts`: a scene with follow-ups gets long.

## `POST /api/analysis` (contract unchanged)

- Each scene's text is turned into the script's 8.2 data (details tagged `user` / `default` / `not_said`, the emotion in the person's words, the correction, a distress flag); then Claude Sonnet writes the reading with the therapist's **"Dil modeli için komut" verbatim** as system prompt, her sentence bank, interpretation tables and example attached (`src/lib/ai/therapist-prompt.ts`, generated from `docs/content/gorev-2-*.md`).
- Output: **plain text paragraphs** separated by blank lines (title, intro, nine scene paragraphs, "Yolculuğun bütünü", "Kapanış", three questions, a small practice, the closing note). Any leftover markdown is stripped. ~650–900 words, ~30 s (see Timing). **Dev B:** your `splitParagraphs` renders it as is.
- Risk anywhere → `analysis` is only the therapist's risk sentence, `distress: true`. Intense distress → `distress: true` with the reading.
- Waterfall uses the general wording ("arzu, tutku, yaşam enerjisi"), per the team decision.

## `POST /api/transcribe` (new: speak the answers)

The person's spoken answer as Turkish text (Wizper, Whisper v3 on fal). Speech → text → the usual `/api/turn` → `/api/scene` → `/api/clip`, so the whole play can be spoken. ~3–8 s per answer; Turkish verified live.

Request: `multipart/form-data` with `sessionId` and `audio` (a `MediaRecorder` blob: `audio/webm` in Chrome/Firefox, `audio/mp4` in Safari; up to 8 MB).
Response `200`: `{ "text": "…" }`. `""` = nothing was said (silence; Whisper's made-up "Altyazı M.K." is filtered). Errors `400`, `429`, `502`: ask the person to type instead.

**Dev A (mic button in the answer box):** put the text **into the answer box, editable**, not straight to `/api/turn`: speech recognition sometimes splits words wrongly (live test: "Kum ılık" → "Kumlılık"), and the person should see and fix it before sending. The confirmation line ("Yani …, böyle mi?") is the second chance.

```ts
const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
const rec = new MediaRecorder(stream);
const parts: Blob[] = [];
rec.ondataavailable = (e) => parts.push(e.data);
rec.onstop = async () => {
  stream.getTracks().forEach((t) => t.stop());
  const form = new FormData();
  form.append("sessionId", sessionId);
  form.append("audio", new Blob(parts, { type: rec.mimeType }), "answer");
  const res = await fetch("/api/transcribe", { method: "POST", body: form });
  const { text } = res.ok ? await res.json() : { text: "" };
  // append `text` to the answer box; if "", say nothing was heard and offer typing
};
rec.start(); // … rec.stop() when the person taps the mic again
```

Privacy: the recording goes to fal storage only so Whisper can read it, with a 10-minute expiry; we don't keep it. Say so next to the mic button (e.g. "Sesin yalnızca yazıya çevrilmek için kullanılır, saklanmaz."). That copy needs the therapist's / team's OK (CLAUDE.md: no invented copy).

## `POST /api/clip` (new, optional: the scenes as one continuous video)

A 10 s video clip (H3 Max Turbo on fal, 768P portrait, 24 fps, MP4 with audio) that starts on the previous scene's final image and ends on this scene's final image. Played back to back, the nine clips are one continuous walk from the white room to the horizon. The first clip opens from plain white into the room. Same rules as the images: no person, only what the person said.

Request:
```json
{ "sessionId": "…", "sceneId": "desert", "answer": "<same text as the final /api/scene call>", "fromImageUrl": "<exit's final imageUrl>", "toImageUrl": "<desert's final imageUrl>", "requestId": "…" }
```
- `fromImageUrl`: required except for `room` (the first scene).
- Call it **once the scene's image is final** (the person moved on, or after the one correction), so a corrected image doesn't pay for two clips (~$0.40 each). The clip renders in ~13–25 s while the person answers the next scene.
- Same `requestId` → same clip, never paid twice.

Response `200`: `{ "videoUrl": "https://…mp4" }`, or `{ "videoUrl": null }` when video is turned off (`VIDEO_MODEL=off`), or `{ "distress": "risk" }`. Errors `400`, `429`, `502`: just show the still image for that scene.

**Dev A/B (playback):** play the clips in scene order in one `<video>`, preloading the next clip so there's no gap; each clip's last frame is the next clip's first frame. If a clip is missing, show that scene's image for a few seconds instead. The audio is generated ambience: mute it or keep it, your call.

## Timing (live, Sunburst medium, 2026-12-06)

- Image: ~15–30 s per scene (reading the answer ~3 s, drawing ~12–25 s). `low` quality is not meaningfully faster.
- `/api/turn`: ~2–4 s (occasionally up to ~15 s when fal's queue is busy).
- Clip: ~13–25 s (fal's own render time is a few seconds; the rest is the queue).
- Reading: ~30 s. Each scene's details are read once and reused by `/api/turn`, `/api/scene` and `/api/analysis` (same server instance), so the reading only writes the text. **Dev A/B:** start `/api/analysis` as soon as the last answer is in, in parallel with the last image, instead of after it: the wait at the end then mostly disappears.

## Caps (in-memory, per server instance)

Per session: 22 images, 90 turns, 3 analyses, 20 clips, 150 recordings. Per IP per hour: 45 / 200 / 8 / 40 / 300. Global: `DAILY_IMAGE_CAP` images/day (default 300 ≈ $10 at Sunburst medium), `DAILY_CLIP_CAP` clips/day (default 150 ≈ $60). A full play with video costs ≈ $4 (≈ $0.35 images + ≈ $3.60 clips). Set a spending limit in the fal dashboard as the hard stop.

## Open

- Therapist sign-off on the waterfall wording and on the first real readings.
