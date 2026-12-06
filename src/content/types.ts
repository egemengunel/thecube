// Shared contract between all three branches. Change only after telling the team.
// Source: docs/superpowers/specs/2026-12-06-kup-testi-design.md

export type SceneId =
  | "room"
  | "desert"
  | "cube"
  | "waterfall"
  | "garden"
  | "horse"
  | "storm"
  | "horizon";

export const SCENE_ORDER: SceneId[] = [
  "room",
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
  questions: string[]; // TR therapist questions, shown as guidance
  baseImage: string; // "/scenes/cube.webp"
  imageInstruction: string; // EN what this scene adds to the image
};

export type Journey = {
  sessionId: string;
  answers: Partial<Record<SceneId, string>>; // free text
  images: Partial<Record<SceneId, string>>; // generated image URLs
};

export const MAX_ANSWER_LENGTH = 1000;
