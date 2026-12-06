import type { Journey } from "@/content/types";

export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function hasStory(journey: Journey | null): boolean {
  if (!journey) return false;
  return Object.values(journey.answers).some((a) => typeof a === "string" && a.trim() !== "");
}

export type AnalysisResult = { analysis: string; distress: boolean };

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

type ShareNav = {
  share?: (data: { title: string; text: string; url: string }) => Promise<void>;
  clipboard?: { writeText: (text: string) => Promise<void> };
};

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

/** Shares ONLY the landing URL. Answers are personal and are never part of the payload. */
export async function shareLanding({ url, nav }: { url: string; nav: ShareNav }): Promise<ShareOutcome> {
  try {
    if (nav.share) {
      await nav.share({
        title: "Küp Testi",
        text: "Çölde yürüdüm, hayalimi çizdim. Sen de dene.",
        url,
      });
      return "shared";
    }
    if (nav.clipboard) {
      await nav.clipboard.writeText(url);
      return "copied";
    }
    return "failed";
  } catch (e) {
    return e instanceof DOMException && e.name === "AbortError" ? "cancelled" : "failed";
  }
}
