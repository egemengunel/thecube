// Builds the image prompt: style + filled scene template + continuity + safety (script 3, 6).
import { IMAGE_RULES, IMAGE_STYLE } from "./style";
import type { SceneCard } from "./scene-cards";
import type { ResolvedField } from "./fields";

export function fillTemplate(template: string, resolved: ResolvedField[]): string {
  const byKey = new Map(resolved.map((f) => [f.key, f.en ?? ""]));
  return template
    .replace(/\{(\w+)\}/g, (_, key: string) => byKey.get(key) ?? "")
    .replace(/\s+,/g, ",")
    .replace(/,(\s*,)+/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,]+|[\s,]+$/g, "")
    .trim();
}

export type PromptInput = {
  card: SceneCard;
  resolved: ResolvedField[];
  hasSceneRef: boolean; // the art director's image of this place, first in image_urls
  hasPreviousImage: boolean; // the last reference image is the previous scene (or this scene's own image)
  correction: string | null; // EN, the person's one correction (script: "Düzeltme")
};

export function buildImagePrompt(p: PromptInput): string {
  const parts = [IMAGE_STYLE + ".", `Scene: ${fillTemplate(p.card.template, p.resolved)}.`];

  if (p.hasSceneRef) {
    parts.push("The first reference image is the art direction for this place: follow its light, colours, photographic look and realism, but draw only what the scene description says. Remove any object, furniture or person in it that the description does not mention (for example a bed).");
  }
  if (p.hasPreviousImage && p.correction) {
    parts.push(`The last reference image is this scene as already drawn. Keep its composition and everything else; change only this: ${p.correction}.`);
  } else if (p.hasPreviousImage && p.card.carry) {
    parts.push(`The last reference image is the previous scene. ${p.card.carry} Draw the new scene described above, not a copy of the previous one.`);
  }
  parts.push(IMAGE_RULES);
  return parts.join(" ");
}

/** Dev A's flow appends "\nDüzeltme: …" to the answer for the one correction. */
export function splitCorrection(answer: string): { base: string; correction: string | null } {
  const i = answer.lastIndexOf("\nDüzeltme:");
  if (i === -1) return { base: answer, correction: null };
  return { base: answer.slice(0, i).trim(), correction: answer.slice(i + "\nDüzeltme:".length).trim() || null };
}
