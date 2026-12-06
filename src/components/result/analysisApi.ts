import type { Journey } from "@/content/types";

export type AnalysisResult = { analysis: string; distress: boolean };

export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export async function requestAnalysis(
  journey: Journey,
  fetchFn: typeof fetch = fetch,
): Promise<AnalysisResult> {
  const res = await fetchFn("/api/analysis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId: journey.sessionId, answers: journey.answers }),
  });
  if (!res.ok) throw new Error(`analysis failed: ${res.status}`);
  const data = (await res.json()) as Partial<AnalysisResult>;
  if (typeof data.analysis !== "string" || data.analysis.trim() === "") {
    throw new Error("analysis response had no text");
  }
  return { analysis: data.analysis, distress: data.distress === true };
}

// The API allows only 3 analyses per session, so a refresh must not ask again.
const cacheKey = (sessionId: string) => `kup.analysis.${sessionId}`;

function browserStorage(): Storage | undefined {
  return typeof window === "undefined" ? undefined : window.sessionStorage;
}

export function loadCachedAnalysis(
  sessionId: string,
  storage: Storage | undefined = browserStorage(),
): AnalysisResult | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(cacheKey(sessionId));
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<AnalysisResult>;
    if (typeof v.analysis !== "string" || typeof v.distress !== "boolean") return null;
    return { analysis: v.analysis, distress: v.distress };
  } catch {
    return null;
  }
}

export function saveCachedAnalysis(
  sessionId: string,
  result: AnalysisResult,
  storage: Storage | undefined = browserStorage(),
): void {
  storage?.setItem(cacheKey(sessionId), JSON.stringify(result));
}

const inFlight = new Map<string, Promise<AnalysisResult>>();

/** Cached → in-flight → new request. A failure is not cached, so "Tekrar dene" can ask again. */
export function getAnalysis(
  journey: Journey,
  { fetchFn = fetch, storage = browserStorage() }: { fetchFn?: typeof fetch; storage?: Storage } = {},
): Promise<AnalysisResult> {
  const cached = loadCachedAnalysis(journey.sessionId, storage);
  if (cached) return Promise.resolve(cached);
  const pending = inFlight.get(journey.sessionId);
  if (pending) return pending;
  const p = requestAnalysis(journey, fetchFn)
    .then((r) => {
      saveCachedAnalysis(journey.sessionId, r, storage);
      return r;
    })
    .finally(() => inFlight.delete(journey.sessionId));
  inFlight.set(journey.sessionId, p);
  return p;
}
