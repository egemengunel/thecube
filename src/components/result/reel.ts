import { SCENE_ORDER, type Journey, type SceneId } from "@/content/types";

/** "If a clip is missing, show that scene's image for a few seconds instead" (dev-c-turn-api spec). */
export const STILL_SECONDS = 4;

export type ReelItem =
  | { sceneId: SceneId; kind: "clip"; src: string; poster?: string }
  | { sceneId: SceneId; kind: "still"; src: string; seconds: number };

type Clips = Partial<Record<SceneId, string>>;

/**
 * Clip URLs from /api/clip. The shared Journey type has no `clips` field yet (Dev A owns it),
 * so read it defensively until the contract adds `clips?: Partial<Record<SceneId, string>>`.
 */
export function journeyClips(journey: Journey): Clips {
  const raw = (journey as Journey & { clips?: unknown }).clips;
  if (typeof raw !== "object" || raw === null) return {};
  const out: Clips = {};
  for (const id of SCENE_ORDER) {
    const v = (raw as Record<string, unknown>)[id];
    if (typeof v === "string" && v) out[id] = v;
  }
  return out;
}

const still = (sceneId: SceneId, src: string): ReelItem => ({ sceneId, kind: "still", src, seconds: STILL_SECONDS });

export function buildReel(journey: Journey): ReelItem[] {
  const clips = journeyClips(journey);
  const reached = (id: SceneId) => !journey.stopped || !!journey.answers[id] || !!journey.images[id];
  const reel: ReelItem[] = [];
  for (const id of SCENE_ORDER) {
    if (!reached(id)) continue;
    const image = journey.images[id];
    const clip = clips[id];
    if (clip) reel.push(image ? { sceneId: id, kind: "clip", src: clip, poster: image } : { sceneId: id, kind: "clip", src: clip });
    else if (image) reel.push(still(id, image));
  }
  return reel;
}

export const hasClips = (reel: ReelItem[]) => reel.some((x) => x.kind === "clip");

/** A clip failed: show its scene's image instead, or drop it if there is none. */
export function withStillFallback(reel: ReelItem[], index: number): ReelItem[] {
  const item = reel[index];
  if (!item || item.kind !== "clip") return reel;
  const copy = reel.slice();
  if (item.poster) copy[index] = still(item.sceneId, item.poster);
  else copy.splice(index, 1);
  return copy;
}

/** The next clip after `index`, so it can load while the current item plays. */
export function nextClipToPreload(reel: ReelItem[], index: number): string | null {
  for (let i = index + 1; i < reel.length; i++) {
    const item = reel[i];
    if (item.kind === "clip") return item.src;
  }
  return null;
}
