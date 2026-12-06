import { SCENE_ORDER, type Journey, type SceneId } from "@/content/types";

const KEY = "kup.journey";
const FLOW_KEY = "kup.flow";

function browserStorage(): Storage | undefined {
  return typeof window === "undefined" ? undefined : window.sessionStorage;
}

export function newJourney(): Journey {
  return { sessionId: crypto.randomUUID(), answers: {}, images: {} };
}

function isRecordOfStrings(v: unknown): v is Record<string, string> {
  return (
    typeof v === "object" &&
    v !== null &&
    !Array.isArray(v) &&
    Object.values(v).every((x) => typeof x === "string")
  );
}

export function loadJourney(storage: Storage | undefined = browserStorage()): Journey | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Record<string, unknown>;
    if (
      typeof v?.sessionId !== "string" ||
      !isRecordOfStrings(v.answers) ||
      !isRecordOfStrings(v.images)
    ) {
      return null;
    }
    const j: Journey = { sessionId: v.sessionId, answers: v.answers, images: v.images };
    if (v.stopped === true) j.stopped = true;
    if (v.distress === "risk") j.distress = "risk";
    return j;
  } catch {
    return null;
  }
}

export function saveJourney(j: Journey, storage: Storage | undefined = browserStorage()): void {
  storage?.setItem(KEY, JSON.stringify(j));
}

export function clearJourney(storage: Storage | undefined = browserStorage()): void {
  storage?.removeItem(KEY);
  storage?.removeItem(FLOW_KEY);
}

/** The play flow's position (owned by the flow; opaque here). */
export function saveFlow(snapshot: unknown, storage: Storage | undefined = browserStorage()): void {
  storage?.setItem(FLOW_KEY, JSON.stringify(snapshot));
}

export function loadFlow<T>(storage: Storage | undefined = browserStorage()): T | null {
  try {
    const raw = storage?.getItem(FLOW_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function withAnswer(j: Journey, sceneId: SceneId, answer: string): Journey {
  return { ...j, answers: { ...j.answers, [sceneId]: answer } };
}

export function withImage(j: Journey, sceneId: SceneId, url: string): Journey {
  return { ...j, images: { ...j.images, [sceneId]: url } };
}

/** Index of the first scene without an answer; SCENE_ORDER.length when all are answered. */
export function currentSceneIndex(j: Journey): number {
  const i = SCENE_ORDER.findIndex((id) => !j.answers[id]);
  return i === -1 ? SCENE_ORDER.length : i;
}

export function isComplete(j: Journey): boolean {
  return currentSceneIndex(j) === SCENE_ORDER.length;
}

/**
 * Only the person's own words from a scene's text: the first answer, then each "Cevap: …"
 * (follow-ups and confirmations are stored as "Soru: …\nCevap: …" lines for /api/turn).
 */
export function ownWords(sceneText: string): string {
  return sceneText
    .split("\n")
    .filter((line) => !line.startsWith("Soru: "))
    .map((line) => line.replace(/^(Cevap|Düzeltme): /, ""))
    .filter((line) => line.trim())
    .join(" ");
}
