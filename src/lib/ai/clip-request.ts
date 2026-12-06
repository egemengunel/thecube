// Validation for POST /api/clip (kept here, not in src/lib/validate.ts, to avoid merge conflicts).
import { MAX_ANSWER_LENGTH, SCENE_ORDER, type SceneId } from "@/content/types";
import { isGeneratedImageUrl, type Parsed } from "@/lib/validate";

export type ClipRequest = {
  sessionId: string;
  sceneId: SceneId;
  /** The scene's text, exactly as sent to /api/scene for the final image (correction included). */
  answer: string;
  /** This scene's final image: the clip ends on it. */
  toImageUrl: string;
  /** The previous scene's final image: the clip starts on it. Not used for the first scene. */
  fromImageUrl?: string;
  requestId: string;
};

export function parseClipRequest(body: unknown): Parsed<ClipRequest> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, error: "Body must be an object" };
  const b = body as Record<string, unknown>;
  const sessionId = typeof b.sessionId === "string" && b.sessionId.length > 0 && b.sessionId.length <= 100 ? b.sessionId : null;
  if (!sessionId) return { ok: false, error: "Missing sessionId" };
  if (typeof b.sceneId !== "string" || !(SCENE_ORDER as string[]).includes(b.sceneId)) return { ok: false, error: "Unknown sceneId" };
  const sceneId = b.sceneId as SceneId;
  const answer = typeof b.answer === "string" ? b.answer.trim() : "";
  if (!answer || answer.length > MAX_ANSWER_LENGTH) return { ok: false, error: `Answer must be 1–${MAX_ANSWER_LENGTH} characters` };
  if (!isGeneratedImageUrl(b.toImageUrl)) return { ok: false, error: "toImageUrl must be a generated image" };
  const first = sceneId === SCENE_ORDER[0];
  if (!first && !isGeneratedImageUrl(b.fromImageUrl)) return { ok: false, error: "fromImageUrl must be the previous scene's image" };
  const requestId = typeof b.requestId === "string" ? b.requestId.slice(0, 200) : "";
  return {
    ok: true,
    value: { sessionId, sceneId, answer, toImageUrl: b.toImageUrl, ...(first ? {} : { fromImageUrl: b.fromImageUrl as string }), requestId },
  };
}
