import { MAX_ANSWER_LENGTH, SCENE_ORDER, type Journey } from "@/content/types";
import { getScene } from "@/content/scenes";
import { newJourney, withAnswer, withImage } from "@/lib/journey";

export type Phase =
  | "intro" // before scene 1
  | "narration" // narration lines appear
  | "writing" // questions + free-text box
  | "generating" // waiting for /api/scene
  | "failed" // first failure: offer a retry
  | "reveal" // the user's image is shown
  | "done"; // all 8 scenes finished

export type FlowState = {
  journey: Journey;
  index: number; // 0..7
  phase: Phase;
  failures: number; // for the current scene
  attempt: number; // bumps on every new generation request
};

export type FlowAction =
  | { type: "LOAD"; journey: Journey | null }
  | { type: "BEGIN" }
  | { type: "NARRATION_DONE" }
  | { type: "SUBMIT"; answer: string }
  | { type: "IMAGE_READY"; url: string }
  | { type: "IMAGE_FAILED" }
  | { type: "RETRY" }
  | { type: "NEXT" };

const sceneIdAt = (i: number) => SCENE_ORDER[i];

/** Builds the starting state, resuming a saved journey at the first scene without an image. */
export function initFlow(saved: Journey | null): FlowState {
  const journey = saved ?? newJourney();
  const base = { journey, failures: 0, attempt: 0 };
  const index = SCENE_ORDER.findIndex((id) => !journey.images[id]);

  if (index === -1) return { ...base, index: SCENE_ORDER.length - 1, phase: "done" };
  if (journey.answers[sceneIdAt(index)]) return { ...base, index, phase: "generating", attempt: 1 };
  if (index === 0) return { ...base, index, phase: "intro" };
  return { ...base, index, phase: "narration" };
}

export function flowReducer(s: FlowState, a: FlowAction): FlowState {
  switch (a.type) {
    case "LOAD":
      return initFlow(a.journey);

    case "BEGIN":
      return s.phase === "intro" ? { ...s, phase: "narration" } : s;

    case "NARRATION_DONE":
      return s.phase === "narration" ? { ...s, phase: "writing" } : s;

    case "SUBMIT": {
      const answer = a.answer.trim();
      if (s.phase !== "writing" || !answer || answer.length > MAX_ANSWER_LENGTH) return s;
      return {
        ...s,
        journey: withAnswer(s.journey, sceneIdAt(s.index), answer),
        phase: "generating",
        failures: 0,
        attempt: s.attempt + 1,
      };
    }

    case "IMAGE_READY":
      if (s.phase !== "generating") return s;
      return { ...s, journey: withImage(s.journey, sceneIdAt(s.index), a.url), phase: "reveal" };

    case "IMAGE_FAILED": {
      if (s.phase !== "generating") return s;
      const failures = s.failures + 1;
      if (failures < 2) return { ...s, failures, phase: "failed" };
      // Second failure: don't block the story, continue with the base image.
      const id = sceneIdAt(s.index);
      return { ...s, failures, journey: withImage(s.journey, id, getScene(id).baseImage), phase: "reveal" };
    }

    case "RETRY":
      return s.phase === "failed" ? { ...s, phase: "generating", attempt: s.attempt + 1 } : s;

    case "NEXT":
      if (s.phase !== "reveal") return s;
      if (s.index >= SCENE_ORDER.length - 1) return { ...s, phase: "done" };
      return { ...s, index: s.index + 1, phase: "narration", failures: 0 };
  }
}
