// Validation for POST /api/turn (kept here, not in src/lib/validate.ts, to avoid merge conflicts).
import { MAX_ANSWER_LENGTH, SCENE_ORDER, type SceneId } from "@/content/types";
import type { Parsed } from "@/lib/validate";

export type TurnRequest = {
  sessionId: string;
  sceneId: SceneId;
  /** The scene so far: every question the guide asked and the person's answers, in order. */
  answer: string;
  /** Follow-up ids already asked in this scene (from earlier /api/turn responses). */
  followUpsAsked: string[];
};

export function parseTurnRequest(body: unknown): Parsed<TurnRequest> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, error: "Body must be an object" };
  const b = body as Record<string, unknown>;
  const sessionId = typeof b.sessionId === "string" && b.sessionId.length > 0 && b.sessionId.length <= 100 ? b.sessionId : null;
  if (!sessionId) return { ok: false, error: "Missing sessionId" };
  if (typeof b.sceneId !== "string" || !(SCENE_ORDER as string[]).includes(b.sceneId)) return { ok: false, error: "Unknown sceneId" };
  const answer = typeof b.answer === "string" ? b.answer.trim() : "";
  if (!answer || answer.length > MAX_ANSWER_LENGTH) return { ok: false, error: `Answer must be 1–${MAX_ANSWER_LENGTH} characters` };
  const asked = b.followUpsAsked ?? [];
  if (!Array.isArray(asked) || asked.length > 10 || !asked.every((x) => typeof x === "string" && x.length <= 60)) {
    return { ok: false, error: "followUpsAsked must be a short list of ids" };
  }
  return { ok: true, value: { sessionId, sceneId: b.sceneId as SceneId, answer, followUpsAsked: asked as string[] } };
}
