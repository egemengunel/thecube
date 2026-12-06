// Builds the image prompt: style + filled scene template + continuity + safety (script 3, 6).
import { IMAGE_SAFETY_RULES, STYLE_PROMPT } from "@/content/scenes";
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
  figureRefCount: number; // reference images of the figure, after the scene reference
  hasPreviousImage: boolean; // the last reference image is the previous scene (or this scene's own image)
  correction: string | null; // EN, the person's one correction (script: "Düzeltme")
};

export function buildImagePrompt(p: PromptInput): string {
  const parts = [STYLE_PROMPT + ".", `Scene: ${fillTemplate(p.card.template, p.resolved)}.`];

  if (p.hasSceneRef) {
    parts.push("The first reference image is the art direction for this place: follow its light, colours, composition and photographic look, but draw only what the scene description says. Remove or replace any object in it that the description does not mention.");
  }
  if (p.figureRefCount > 0) {
    const first = p.hasSceneRef ? "The next" : "The first";
    const which = p.figureRefCount === 1 ? `${first} reference image shows` : `${first} ${p.figureRefCount} reference images show`;
    parts.push(`${which} the figure: draw the same faceless silhouette seen from behind, same plain clothing and proportions. Use them only for the figure, not for the setting.`);
  }
  if (p.hasPreviousImage && p.correction) {
    parts.push(`The last reference image is this scene as already drawn. Keep its composition, figure and everything else; change only this: ${p.correction}.`);
  } else if (p.hasPreviousImage && p.card.carry) {
    parts.push(`The last reference image is the previous scene. ${p.card.carry} Draw the new scene described above, not a copy of the previous one.`);
  }
  parts.push(IMAGE_SAFETY_RULES);
  return parts.join(" ");
}

/** Dev A's flow appends "\nDüzeltme: …" to the answer for the one correction. */
export function splitCorrection(answer: string): { base: string; correction: string | null } {
  const i = answer.lastIndexOf("\nDüzeltme:");
  if (i === -1) return { base: answer, correction: null };
  return { base: answer.slice(0, i).trim(), correction: answer.slice(i + "\nDüzeltme:".length).trim() || null };
}
