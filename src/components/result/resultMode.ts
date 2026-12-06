import type { Journey } from "@/content/types";

/**
 * empty   → nothing played yet
 * stopped → the person chose to stop (script 2.2): short, soft page with support info, no analysis
 * full    → story recap + analysis
 */
export type ResultMode = "empty" | "stopped" | "full";

const filled = (v: Record<string, string | undefined>) =>
  Object.values(v).some((x) => typeof x === "string" && x.trim() !== "");

export function resultMode(journey: Journey | null): ResultMode {
  if (!journey) return "empty";
  if (journey.stopped) return "stopped";
  return filled(journey.answers) || filled(journey.images) ? "full" : "empty";
}
