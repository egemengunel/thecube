// TEMP STUB (Dev B): mirrors the contract in docs/superpowers/specs/2026-12-06-kup-testi-design.md.
// Dev A owns this file. On merge, take Dev A's version.
export type SceneId =
  | "room" | "desert" | "cube" | "waterfall"
  | "garden" | "horse" | "storm" | "horizon";

export type Journey = {
  sessionId: string;
  answers: Partial<Record<SceneId, string>>;
  images: Partial<Record<SceneId, string>>;
};
