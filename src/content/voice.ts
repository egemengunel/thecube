// What the voice says, in order. Audio files are generated once by
// `npm run voice` into public/audio/<id>.mp3 and listed in voice-manifest.json.
import type { SceneId } from "./types";
import { CLOSING_LINE, scenes } from "./scenes";

export type VoiceClip = { id: string; text: string };

export const WELCOME_ID = "welcome";
export const CLOSING_ID = "closing";

// New copy (not in the therapist notes yet): needs the therapist's sign-off.
export const WELCOME_TEXT =
  "Hoş geldin. Şimdi seninle küçük bir yolculuğa çıkacağız. Sana bazı sorular soracağım. Uzun uzun düşünme; aklına ilk gelen görüntüyü yaz.";

export const narrationClipId = (scene: SceneId, line: number) => `${scene}-n${line}`;
export const questionClipId = (scene: SceneId, q: number) => `${scene}-q${q}`;
export const clipFile = (id: string) => `/audio/${id}.mp3`;

export function voiceClips(): VoiceClip[] {
  const clips: VoiceClip[] = [{ id: WELCOME_ID, text: WELCOME_TEXT }];
  for (const s of scenes) {
    s.narration.split("\n").forEach((text, i) => clips.push({ id: narrationClipId(s.id, i), text }));
    s.questions.forEach((text, i) => clips.push({ id: questionClipId(s.id, i), text }));
  }
  clips.push({ id: CLOSING_ID, text: CLOSING_LINE });
  return clips;
}

/** FNV-1a over UTF-16 code units, as 8 hex chars. Used to spot clips whose text changed. */
export function hashText(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
