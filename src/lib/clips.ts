// Scene clips (Dev C's /api/clip): one 10 s video per scene, from the previous scene's final
// image to this scene's final image. Requested once a scene's image is final (the person moved
// on), played back to back on /result. The store lives at module level so a clip still
// rendering when the person reaches /result (client navigation) keeps going.
import { SCENE_ORDER, type Journey, type SceneId } from "@/content/types";
import { isGeneratedImageUrl } from "./validate";

/** sceneId → video url, or null when the clip failed / video is off (show the still image). */
export type Clips = Partial<Record<SceneId, string | null>>;

const key = (sessionId: string) => `kup.clips.${sessionId}`;

export function createClipStore({
  fetchFn = (...a: Parameters<typeof fetch>) => fetch(...a),
  storage = typeof window === "undefined" ? undefined : window.sessionStorage,
}: { fetchFn?: typeof fetch; storage?: Storage } = {}) {
  const inFlight = new Map<string, Promise<void>>();
  const listeners = new Set<() => void>();

  const load = (sessionId: string): Clips => {
    try {
      return JSON.parse(storage?.getItem(key(sessionId)) ?? "{}") as Clips;
    } catch {
      return {};
    }
  };
  const save = (sessionId: string, sceneId: SceneId, url: string | null) => {
    storage?.setItem(key(sessionId), JSON.stringify({ ...load(sessionId), [sceneId]: url }));
    listeners.forEach((l) => l());
  };

  /** Asks for the scene's clip once. Never throws. */
  function request(journey: Journey, sceneId: SceneId): Promise<void> {
    const { sessionId } = journey;
    const i = SCENE_ORDER.indexOf(sceneId);
    const to = journey.images[sceneId];
    const from = i > 0 ? journey.images[SCENE_ORDER[i - 1]] : undefined;
    const answer = journey.answers[sceneId];
    // A base image (generation failed twice) can't be a clip's first or last frame.
    if (!answer || !isGeneratedImageUrl(to) || (i > 0 && !isGeneratedImageUrl(from))) return Promise.resolve();
    const id = `${sessionId}:${sceneId}`;
    if (sceneId in load(sessionId)) return Promise.resolve();
    const running = inFlight.get(id);
    if (running) return running;

    const p = fetchFn("/api/clip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        sceneId,
        answer,
        toImageUrl: to,
        ...(from ? { fromImageUrl: from } : {}),
        requestId: `${id}:clip:${to}`,
      }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { videoUrl?: unknown };
        save(sessionId, sceneId, res.ok && typeof data.videoUrl === "string" ? data.videoUrl : null);
      })
      .catch(() => save(sessionId, sceneId, null))
      .finally(() => {
        inFlight.delete(id);
        listeners.forEach((l) => l());
      });
    inFlight.set(id, p);
    listeners.forEach((l) => l());
    return p;
  }

  return {
    request,
    load,
    /** The running request for a scene's clip, if any. */
    pending: (sessionId: string, sceneId: SceneId) => inFlight.get(`${sessionId}:${sceneId}`),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export const clips = createClipStore();
