// TEMP STUB (Dev B): Dev A owns this file. On merge, take Dev A's version.
import type { Journey } from "@/content/types";

const KEY = "kup-testi-journey";

export function loadJourney(): Journey | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Journey) : null;
  } catch {
    return null;
  }
}
