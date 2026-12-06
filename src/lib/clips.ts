// Scene clips (Dev C's /api/clip): one 10 s video per scene, from the previous scene's final
// image to this scene's final image. Requested once a scene's image is final (the person moved
// on), played back to back on /result. The store lives at module level so a clip still
// rendering when the person reaches /result (client navigation) keeps going.
import { SCENE_ORDER, type Journey, type SceneId } from "@/content/types";
import { isGeneratedImageUrl } from "./validate";

/** sceneId → video url, or null when the clip failed / video is off (show the still image). */
export type Clips = Partial<Record<SceneId, string | null>>;

/** Stored per scene: which image the clip ends on (`to`), so a corrected image gets a new clip. */
type Entry = { to: string; url: string | null };
type Raw = Partial<Record<SceneId, Entry>>;

const key = (sessionId: string) => `kup.clips.${sessionId}`;

export function createClipStore({
  fetchFn = (...a: Parameters<typeof fetch>) => fetch(...a),
  storage = typeof window === "undefined" ? undefined : window.sessionStorage,
}: { fetchFn?: typeof fetch; storage?: Storage } = {}) {
  // Per scene: the latest request (the image it ends on) and its promise.
  const inFlight = new Map<string, { to: string; promise: Promise<void> }>();
  // Per scene: the image of the newest request, so an older clip finishing late is ignored.
  const latest = new Map<string, string>();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());

  const loadRaw = (sessionId: string): Raw => {
    try {
      const raw = JSON.parse(storage?.getItem(key(sessionId)) ?? "{}") as Record<string, unknown>;
      const out: Raw = {};
      for (const [id, v] of Object.entries(raw)) {
        if (v && typeof v === "object" && typeof (v as Entry).to === "string") out[id as SceneId] = v as Entry;
      }
      return out;
    } catch {
      return {};
    }
  };
  const save = (sessionId: string, sceneId: SceneId, entry: Entry) => {
    storage?.setItem(key(sessionId), JSON.stringify({ ...loadRaw(sessionId), [sceneId]: entry }));
    notify();
  };

  /** The latest clip per scene (for the player on /result). */
  const load = (sessionId: string): Clips => {
    const out: Clips = {};
    for (const [id, e] of Object.entries(loadRaw(sessionId))) out[id as SceneId] = e!.url;
    return out;
  };

  /** The clip that ends on this exact image: url, null (failed / off) or undefined (not done). */
  const clipFor = (sessionId: string, sceneId: SceneId, to: string): string | null | undefined => {
    const e = loadRaw(sessionId)[sceneId];
    return e && e.to === to ? e.url : undefined;
  };

  /** Asks for the clip that ends on the scene's current image, once per image. Never throws. */
  function request(journey: Journey, sceneId: SceneId): Promise<void> {
    const { sessionId } = journey;
    const i = SCENE_ORDER.indexOf(sceneId);
    const to = journey.images[sceneId];
    const from = i > 0 ? journey.images[SCENE_ORDER[i - 1]] : undefined;
    const answer = journey.answers[sceneId];
    // A base image (generation failed twice) can't be a clip's first or last frame.
    if (!answer || !isGeneratedImageUrl(to) || (i > 0 && !isGeneratedImageUrl(from))) return Promise.resolve();
    if (clipFor(sessionId, sceneId, to) !== undefined) return Promise.resolve();
    const id = `${sessionId}:${sceneId}`;
    const running = inFlight.get(id);
    if (running?.to === to) return running.promise;

    const promise = fetchFn("/api/clip", {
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
        return res.ok && typeof data.videoUrl === "string" ? data.videoUrl : null;
      })
      .catch(() => null)
      .then((url) => {
        if (inFlight.get(id)?.to === to) inFlight.delete(id);
        // The image was corrected meanwhile: this clip ends on an image that's no longer shown.
        if (latest.get(id) !== to) return;
        save(sessionId, sceneId, { to, url });
      });
    inFlight.set(id, { to, promise });
    latest.set(id, to);
    notify();
    return promise;
  }

  return {
    request,
    load,
    clipFor,
    /** The running request for a scene's clip, if any. */
    pending: (sessionId: string, sceneId: SceneId) => inFlight.get(`${sessionId}:${sceneId}`)?.promise,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export const clips = createClipStore();
