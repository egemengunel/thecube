// Shared contract between all three branches. Change only after telling the team.
// Source: docs/superpowers/specs/2026-12-06-kup-testi-design.md

export type SceneId =
  | "room"
  | "exit"
  | "desert"
  | "cube"
  | "waterfall"
  | "garden"
  | "horse"
  | "storm"
  | "horizon";

export const SCENE_ORDER: SceneId[] = [
  "room",
  "exit",
  "desert",
  "cube",
  "waterfall",
  "garden",
  "horse",
  "storm",
  "horizon",
];

export type Scene = {
  id: SceneId;
  title: string; // TR "Küp"
  narration: string; // TR guided-imagination text, lines separated by \n
  questions: string[]; // TR open question(s) + emotion question, read aloud one by one
  hint: string; // TR sensory scaffold ("duyusal iskele"), offered when the person is stuck
  waiting: string; // TR line spoken while the image is generating
  baseImage: string; // "/scenes/cube.webp"
  imageInstruction: string; // EN prompt template from the therapist's scene card ({placeholders} filled by Dev C)
};

export type Journey = {
  sessionId: string;
  answers: Partial<Record<SceneId, string>>; // free text
  images: Partial<Record<SceneId, string>>; // generated image URLs
  // The person chose to stop early (script 2.2). The result page should then be short and soft,
  // or skipped, and always show support information.
  stopped?: boolean;
  /** Set when the flow stopped for risk words (script 2.2): no reading, 112 and support. */
  distress?: "risk";
};

export const MAX_ANSWER_LENGTH = 2000;
