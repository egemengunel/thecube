// Everything the guide says, in order. Audio is generated once by
// `npm run voice -- --voice <voice>` into public/audio/<id>.mp3 and listed in voice-manifest.json.
import type { SceneId } from "./types";
import { CLOSING_LINES, DISTRESS_CLOSING, OPENING_LINES, PHRASES, scenes } from "./scenes";
import { SCENE_CARDS } from "@/lib/ai/scene-cards";

/** `pauseAfterMs`: silence the player keeps after the clip (works with any TTS provider). */
export type VoiceClip = { id: string; text: string; pauseAfterMs?: number };

export type PhraseKey = keyof typeof PHRASES;

export const openingClipId = (i: number) => `opening-${i}`;
export const closingClipId = (i: number) => `closing-${i}`;
export const narrationClipId = (scene: SceneId, line: number) => `${scene}-n${line}`;
export const questionClipId = (scene: SceneId, q: number) => `${scene}-q${q}`;
export const hintClipId = (scene: SceneId) => `${scene}-hint`;
export const waitingClipId = (scene: SceneId) => `${scene}-wait`;
export const phraseClipId = (key: PhraseKey) =>
  `phrase-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
export const DISTRESS_CLOSING_ID = "closing-distress";
/** Follow-up ids from /api/turn look like "room.light". */
export const followUpClipId = (followUpId: string) => `followup-${followUpId.toLowerCase().replace(/[^a-z0-9-]/g, "-")}`;
export const clipFile = (id: string) => `/audio/${id}.mp3`;

// Short silences after the breathing lines (the script asks ~15 s; shortened so the walk keeps moving).
const PAUSES_MS: Record<string, number> = {
  "Birlikte üç nefes alalım…": 3000,
  "Şimdi dikkatini nefesine getir. Birkaç nefes…": 2000,
  "Hazır olduğunda gözlerini aç ve bulunduğun yere dön.": 500,
};

const clip = (id: string, text: string): VoiceClip =>
  PAUSES_MS[text] ? { id, text, pauseAfterMs: PAUSES_MS[text] } : { id, text };

/** What the TTS engine reads for a clip. */
export const speechOf = (c: VoiceClip) => c.text;

export function voiceClips(): VoiceClip[] {
  const clips: VoiceClip[] = OPENING_LINES.map((t, i) => clip(openingClipId(i), t));
  for (const s of scenes) {
    s.narration.split("\n").forEach((t, i) => clips.push(clip(narrationClipId(s.id, i), t)));
    s.questions.forEach((t, i) => clips.push(clip(questionClipId(s.id, i), t)));
    clips.push(clip(hintClipId(s.id), s.hint));
    clips.push(clip(waitingClipId(s.id), s.waiting));
  }
  CLOSING_LINES.forEach((t, i) => clips.push(clip(closingClipId(i), t)));
  clips.push(clip(DISTRESS_CLOSING_ID, DISTRESS_CLOSING));
  for (const key of Object.keys(PHRASES) as PhraseKey[]) clips.push(clip(phraseClipId(key), PHRASES[key]));
  // Dev C's follow-up questions (script, "Görsel motoru için" per scene).
  for (const card of Object.values(SCENE_CARDS)) {
    for (const f of card.fields) if (f.followUp) clips.push(clip(followUpClipId(`${card.id}.${f.key}`), f.followUp));
  }
  return clips;
}

const byId = new Map(voiceClips().map((c) => [c.id, c]));
export const hasClip = (id: string) => byId.has(id);
export const getClip = (id: string): VoiceClip => {
  const c = byId.get(id);
  if (!c) throw new Error(`Unknown voice clip: ${id}`);
  return c;
};

/** FNV-1a over UTF-16 code units, as 8 hex chars. Used to spot clips whose text changed. */
export function hashText(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
