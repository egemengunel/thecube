// What the guide says next within a scene (script 1.2, 4: follow-up + teyit).
import { MAX_FOLLOW_UPS, type SceneCard } from "./scene-cards";
import type { ResolvedField } from "./fields";

export type FollowUp = { id: string; text: string };

/** Short answers get the scene's sensory hint (script 1.3: "Çok kısa cevap"). */
export const SHORT_ANSWER_CHARS = 12;

export function followUpId(sceneId: string, key: string): string {
  return `${sceneId}.${key}`;
}

/**
 * The next follow-up for a required detail the person hasn't mentioned, in card order,
 * skipping ones already asked, at most MAX_FOLLOW_UPS per scene. null = move on.
 */
export function nextFollowUp(card: SceneCard, resolved: ResolvedField[], asked: string[]): FollowUp | null {
  if (asked.length >= MAX_FOLLOW_UPS) return null;
  for (const spec of card.fields) {
    if (!spec.required || !spec.followUp) continue;
    const id = followUpId(card.id, spec.key);
    if (asked.includes(id)) continue;
    const r = resolved.find((f) => f.key === spec.key);
    if (r?.source !== "user") return { id, text: spec.followUp };
  }
  return null;
}

/**
 * Teyit: "Yani [kişinin kelimeleri]. Böyle mi?" — built only from the person's own words,
 * never from defaults, so the guide adds nothing (script 1.2 rule 5).
 */
export function confirmation(resolved: ResolvedField[], transcript = ""): string | null {
  const lower = (s: string) => s.toLocaleLowerCase("tr-TR");
  const text = lower(transcript);
  const phrases = resolved
    .filter((f) => f.source === "user" && f.tr)
    .map((f) => (f.tr as string).replace(/[.!?…]+$/, "").trim())
    .filter(Boolean)
    // In the order the person said them.
    .map((p) => ({ p, at: text.indexOf(lower(p)) }))
    .sort((a, b) => (a.at === -1 ? Infinity : a.at) - (b.at === -1 ? Infinity : b.at))
    .map((x) => x.p);
  // Drop repeats and phrases already contained in a longer one ("ılık" in "kum ılık ve yumuşak").
  const kept = phrases.filter((p, i) => !phrases.some((q, j) => j !== i && lower(q).includes(lower(p)) && (q.length > p.length || j < i)));
  if (kept.length === 0) return null;
  const words = kept.map((p) => (/^[A-ZÇĞİÖŞÜ][a-zçğıöşü]/.test(p) ? lower(p[0]) + p.slice(1) : p));
  return `Yani ${words.join(", ")}. Böyle mi?`;
}

export function isShortAnswer(firstAnswer: string): boolean {
  return firstAnswer.trim().length < SHORT_ANSWER_CHARS;
}
