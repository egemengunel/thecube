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
  | "revising" // the person writes their one correction for this scene
  | "closing" // grounding close after the last scene
  | "done"; // finished, go to /result

export type FlowState = {
  journey: Journey;
  index: number; // 0..SCENE_ORDER.length-1
  phase: Phase;
  failures: number; // for the current scene
  attempt: number; // bumps on every new generation request
  revised: boolean; // the one correction for this scene has been used
  revising: boolean; // the current generation is a correction (send the current image as input)
};

export type FlowAction =
  | { type: "LOAD"; journey: Journey | null }
  | { type: "BEGIN" }
  | { type: "NARRATION_DONE" }
  | { type: "SUBMIT"; answer: string }
  | { type: "IMAGE_READY"; url: string }
  | { type: "IMAGE_FAILED" }
  | { type: "RETRY" }
  | { type: "REVISE" }
  | { type: "CANCEL_REVISE" }
  | { type: "NEXT" }
  | { type: "STOP" }
  | { type: "FINISH" };

const sceneIdAt = (i: number) => SCENE_ORDER[i];

/** Builds the starting state, resuming a saved journey at the first scene without an image. */
export function initFlow(saved: Journey | null): FlowState {
  const journey = saved ?? newJourney();
  const base = { journey, failures: 0, attempt: 0, revised: false, revising: false };
  const index = SCENE_ORDER.findIndex((id) => !journey.images[id]);

  if (journey.stopped) return { ...base, index: Math.max(0, index), phase: "done" };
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
      const text = a.answer.trim();
      if (!text) return s;
      const id = sceneIdAt(s.index);
      if (s.phase === "writing") {
        if (text.length > MAX_ANSWER_LENGTH) return s;
        return { ...s, journey: withAnswer(s.journey, id, text), phase: "generating", failures: 0, attempt: s.attempt + 1 };
      }
      if (s.phase === "revising") {
        const answer = `${s.journey.answers[id] ?? ""}\nDüzeltme: ${text}`.trim();
        if (answer.length > MAX_ANSWER_LENGTH) return s;
        return {
          ...s,
          journey: withAnswer(s.journey, id, answer),
          phase: "generating",
          failures: 0,
          attempt: s.attempt + 1,
          revised: true,
          revising: true,
        };
      }
      return s;
    }

    case "IMAGE_READY":
      if (s.phase !== "generating") return s;
      return { ...s, journey: withImage(s.journey, sceneIdAt(s.index), a.url), phase: "reveal", revising: false };

    case "IMAGE_FAILED": {
      if (s.phase !== "generating") return s;
      const failures = s.failures + 1;
      if (failures < 2) return { ...s, failures, phase: "failed" };
      // Second failure: don't block the story. Keep the image we have (a failed correction),
      // otherwise continue with the base image.
      const id = sceneIdAt(s.index);
      const journey = s.journey.images[id] ? s.journey : withImage(s.journey, id, getScene(id).baseImage);
      return { ...s, failures, journey, phase: "reveal", revising: false };
    }

    case "RETRY":
      return s.phase === "failed" ? { ...s, phase: "generating", attempt: s.attempt + 1 } : s;

    case "REVISE":
      return s.phase === "reveal" && !s.revised ? { ...s, phase: "revising" } : s;

    case "CANCEL_REVISE":
      return s.phase === "revising" ? { ...s, phase: "reveal" } : s;

    case "NEXT":
      if (s.phase !== "reveal") return s;
      if (s.index >= SCENE_ORDER.length - 1) return { ...s, phase: "closing" };
      return { ...s, index: s.index + 1, phase: "narration", failures: 0, revised: false, revising: false };

    case "STOP":
      // Script 2.2: the person can stop at any time; go to the grounding close.
      if (s.phase === "intro" || s.phase === "closing" || s.phase === "done") return s;
      return { ...s, journey: { ...s.journey, stopped: true }, phase: "closing", revising: false };

    case "FINISH":
      return s.phase === "closing" ? { ...s, phase: "done" } : s;
  }
}
