// Request validation for /api/scene and /api/analysis. Dev C reuses these.
import { MAX_ANSWER_LENGTH, SCENE_ORDER, type SceneId } from "@/content/types";

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export type SceneRequest = {
  sessionId: string;
  sceneId: SceneId;
  answer: string;
  previousImageUrl?: string;
};

export type AnalysisRequest = {
  sessionId: string;
  answers: Partial<Record<SceneId, string>>;
};

// Only images we generated may be fed back into the image model (fal output, or a Vercel Blob copy).
const IMAGE_HOSTS = [".fal.media", ".public.blob.vercel-storage.com"];
export function isGeneratedImageUrl(v: unknown): v is string {
  if (typeof v !== "string") return false;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && IMAGE_HOSTS.some((h) => u.hostname.endsWith(h));
  } catch {
    return false;
  }
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isSceneId = (v: unknown): v is SceneId =>
  typeof v === "string" && (SCENE_ORDER as string[]).includes(v);

function cleanAnswer(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length > 0 && t.length <= MAX_ANSWER_LENGTH ? t : null;
}

function sessionIdOf(body: Record<string, unknown>): string | null {
  const s = body.sessionId;
  return typeof s === "string" && s.length > 0 && s.length <= 100 ? s : null;
}

export function parseSceneRequest(body: unknown): Parsed<SceneRequest> {
  if (!isObject(body)) return { ok: false, error: "Body must be an object" };
  const sessionId = sessionIdOf(body);
  if (!sessionId) return { ok: false, error: "Missing sessionId" };
  if (!isSceneId(body.sceneId)) return { ok: false, error: "Unknown sceneId" };
  const answer = cleanAnswer(body.answer);
  if (!answer) return { ok: false, error: `Answer must be 1–${MAX_ANSWER_LENGTH} characters` };
  const value: SceneRequest = { sessionId, sceneId: body.sceneId, answer };
  if (isGeneratedImageUrl(body.previousImageUrl)) value.previousImageUrl = body.previousImageUrl;
  return { ok: true, value };
}

export function parseAnalysisRequest(body: unknown): Parsed<AnalysisRequest> {
  if (!isObject(body)) return { ok: false, error: "Body must be an object" };
  const sessionId = sessionIdOf(body);
  if (!sessionId) return { ok: false, error: "Missing sessionId" };
  if (!isObject(body.answers)) return { ok: false, error: "Missing answers" };
  const answers: Partial<Record<SceneId, string>> = {};
  for (const [k, v] of Object.entries(body.answers)) {
    const a = cleanAnswer(v);
    if (!isSceneId(k) || !a) return { ok: false, error: `Bad answer for ${k}` };
    answers[k] = a;
  }
  if (Object.keys(answers).length === 0) return { ok: false, error: "No answers" };
  return { ok: true, value: { sessionId, answers } };
}
