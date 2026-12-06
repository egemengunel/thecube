// Extracted scene details and how they resolve against a scene card (script 8.2).
import type { SceneCard } from "./scene-cards";

export type Distress = "none" | "mild" | "intense" | "risk";
export const DISTRESS_LEVELS: Distress[] = ["none", "mild", "intense", "risk"];

/** One detail as the LLM extracted it: the person's own Turkish words + an English image phrase. */
export type ExtractedField = { tr: string | null; en: string | null };

export type Extraction = {
  fields: Record<string, ExtractedField>;
  distress: Distress;
  /** EN image phrase for the person's one correction ("Düzeltme: …"), if any. */
  correction: string | null;
  /** The person's own words about how they felt in this scene (TR), if any. Never goes into the image. */
  emotion: string | null;
};

export type Source = "user" | "default" | "not_said";

export type ResolvedField = {
  key: string;
  tr: string | null;
  en: string | null;
  source: Source;
};

const MAX_PHRASE = 160;

/** Strips anything that could break the prompt template and caps the length. */
export function cleanPhrase(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/[{}<>\n\r\t]/g, " ").replace(/\s+/g, " ").trim();
  if (!t || /^(null|none|n\/a|unknown|-)$/i.test(t)) return null;
  return t.slice(0, MAX_PHRASE);
}

/** Validates raw LLM JSON against the card; unknown keys are dropped. */
export function normaliseExtraction(card: SceneCard, raw: unknown): Extraction {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rawFields = (obj.fields && typeof obj.fields === "object" ? obj.fields : {}) as Record<string, unknown>;
  const fields: Record<string, ExtractedField> = {};
  for (const spec of card.fields) {
    const f = (rawFields[spec.key] ?? {}) as Record<string, unknown>;
    const tr = cleanPhrase(f.tr);
    const en = cleanPhrase(f.en);
    // A detail counts as said only if we have the person's words for it.
    fields[spec.key] = tr ? { tr, en: en ?? null } : { tr: null, en: null };
  }
  const distress = DISTRESS_LEVELS.includes(obj.distress as Distress) ? (obj.distress as Distress) : "none";
  return { fields, distress, correction: cleanPhrase(obj.correction), emotion: cleanPhrase(obj.emotion) };
}

export function resolveFields(card: SceneCard, ex: Extraction): ResolvedField[] {
  return card.fields.map((spec) => {
    const f = ex.fields[spec.key];
    if (f?.tr && f.en) return { key: spec.key, tr: f.tr, en: f.en, source: "user" };
    if (spec.fallback) return { key: spec.key, tr: null, en: spec.fallback, source: "default" };
    return { key: spec.key, tr: f?.tr ?? null, en: null, source: "not_said" };
  });
}

export function maxDistress(...levels: Distress[]): Distress {
  return levels.reduce((a, b) => (DISTRESS_LEVELS.indexOf(b) > DISTRESS_LEVELS.indexOf(a) ? b : a), "none");
}
