import { MAX_ANSWER_LENGTH, SCENE_ORDER, type Journey } from "@/content/types";
import { getScene } from "@/content/scenes";
import { newJourney, withAnswer, withImage } from "@/lib/journey";

export type Phase =
  | "intro" // before scene 1
  | "narration" // narration lines appear
  | "writing" // questions + free-text box
  | "checking" // waiting for /api/turn after an answer
  | "followup" // the guide asks one follow-up (or the scene's hint after a very short answer)
  | "confirming" // "Yani …. Böyle mi?" before the image
  | "generating" // waiting for /api/scene
  | "failed" // first failure: offer a retry
  | "reveal" // the user's image is shown
  | "revising" // the person writes their one correction for this scene
  | "closing" // grounding close after the last scene
  | "crisis" // risk words: stop at once, show 112 and the support note
  | "done"; // finished, go to /result

export type FollowUp = { id: string; text: string };
export type Distress = "none" | "mild" | "intense" | "risk";
/** What /api/turn answers after each answer (Dev C's contract). */
export type TurnResult = { followUp: FollowUp | null; confirmation: string | null; short: boolean; distress: Distress };

/** Follow-up id for the scene's hint after a very short answer; never sent to /api/turn. */
export const HINT_FOLLOW_UP = "hint";

export type FlowState = {
  journey: Journey;
  index: number; // 0..SCENE_ORDER.length-1
  phase: Phase;
  failures: number; // for the current scene
  attempt: number; // bumps on every new generation request
  revised: boolean; // the one correction for this scene has been used
  revising: boolean; // the current generation is a correction (send the current image as input)
  turn: number; // bumps on every answer, so /api/turn runs again
  followUp: FollowUp | null; // the question being answered in "followup"
  asked: string[]; // follow-up ids asked in this scene (sent to /api/turn)
  hinted: boolean; // the hint for a short answer has been given in this scene
  confirmation: string | null; // shown in "confirming"
  confirmed: boolean; // the confirmation was answered: after the next turn, generate
};

/** What we store next to the journey so a refresh resumes exactly where the person was. */
export type FlowSnapshot = Pick<
  FlowState,
  "index" | "phase" | "revised" | "revising" | "followUp" | "asked" | "hinted" | "confirmation" | "confirmed"
> & {
  sessionId: string;
};

export const snapshotOf = (s: FlowState): FlowSnapshot => ({
  sessionId: s.journey.sessionId,
  index: s.index,
  phase: s.phase,
  revised: s.revised,
  revising: s.revising,
  followUp: s.followUp,
  asked: s.asked,
  hinted: s.hinted,
  confirmation: s.confirmation,
  confirmed: s.confirmed,
});

export type FlowAction =
  | { type: "LOAD"; journey: Journey | null; snapshot?: FlowSnapshot | null }
  | { type: "BEGIN" }
  | { type: "NARRATION_DONE" }
  | { type: "SUBMIT"; answer: string }
  | ({ type: "TURN_RESULT" } & TurnResult)
  | { type: "TURN_FAILED" }
  | { type: "CONFIRM" }
  | { type: "DISTRESS_RISK" }
  | { type: "IMAGE_READY"; url: string }
  | { type: "IMAGE_FAILED" }
  | { type: "RETRY" }
  | { type: "REVISE" }
  | { type: "KEEP_CURRENT" }
  | { type: "CANCEL_REVISE" }
  | { type: "NEXT" }
  | { type: "STOP" }
  | { type: "FINISH" };

const sceneIdAt = (i: number) => SCENE_ORDER[i];
const DUZELTME = "\nDüzeltme: ";

/** How a follow-up and its answer are added to the scene's text for /api/turn and /api/scene. */
export const qa = (question: string, answer: string) => `\nSoru: ${question}\nCevap: ${answer}`;

const freshScene = {
  failures: 0,
  revised: false,
  revising: false,
  followUp: null,
  asked: [] as string[],
  hinted: false,
  confirmation: null,
  confirmed: false,
};

const toGenerating = (s: FlowState): FlowState => ({ ...s, phase: "generating", failures: 0, attempt: s.attempt + 1 });
const toChecking = (s: FlowState, journey: Journey): FlowState => ({ ...s, journey, phase: "checking", turn: s.turn + 1 });
const stopped = (s: FlowState, phase: "closing" | "crisis"): FlowState => ({
  ...s,
  journey: { ...s.journey, stopped: true },
  phase,
  revising: false,
});

/** Undo a correction that never made it into an image. */
function dropCorrection(s: FlowState): FlowState {
  const id = sceneIdAt(s.index);
  const answer = s.journey.answers[id] ?? "";
  const cut = answer.lastIndexOf(DUZELTME);
  if (cut === -1) return { ...s, revising: false };
  return { ...s, journey: withAnswer(s.journey, id, answer.slice(0, cut)), revising: false };
}

/**
 * Builds the starting state. With a snapshot from the same session, resume exactly there
 * (so the closing, a reveal or a correction aren't skipped). Otherwise resume at the first
 * scene without an image.
 */
export function initFlow(saved: Journey | null, snapshot?: FlowSnapshot | null): FlowState {
  const journey = saved ?? newJourney();
  const base = { journey, ...freshScene, attempt: 0, turn: 0 };

  if (saved && snapshot && snapshot.sessionId === saved.sessionId && validSnapshot(snapshot)) {
    const { index, revised, revising } = snapshot;
    // A generation or turn that was in flight is requested again (attempt/turn > 0 triggers it).
    const phase = snapshot.phase === "failed" ? "generating" : snapshot.phase;
    return {
      ...base,
      index,
      phase,
      revised,
      revising: phase === "generating" && revising,
      attempt: 1,
      turn: 1,
      followUp: phase === "followup" ? (snapshot.followUp ?? null) : null,
      asked: Array.isArray(snapshot.asked) ? snapshot.asked.filter((x) => typeof x === "string") : [],
      hinted: snapshot.hinted === true,
      confirmation: phase === "confirming" ? (snapshot.confirmation ?? null) : null,
      confirmed: snapshot.confirmed === true,
    };
  }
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
      return initFlow(a.journey, a.snapshot);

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
        return toChecking(s, withAnswer(s.journey, id, text));
      }
      if ((s.phase === "followup" && s.followUp) || (s.phase === "confirming" && s.confirmation)) {
        const question = s.phase === "followup" ? s.followUp!.text : s.confirmation!;
        const answer = `${s.journey.answers[id] ?? ""}${qa(question, text)}`;
        if (answer.length > MAX_ANSWER_LENGTH) return s;
        const next = toChecking(s, withAnswer(s.journey, id, answer));
        return s.phase === "confirming" ? { ...next, confirmed: true, confirmation: null } : { ...next, followUp: null };
      }
      if (s.phase === "revising") {
        const answer = `${s.journey.answers[id] ?? ""}${DUZELTME}${text}`.trim();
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

    case "TURN_RESULT": {
      if (s.phase !== "checking") return s;
      if (a.distress === "risk") return stopped(s, "crisis");
      if (a.distress === "intense") return stopped(s, "closing");
      if (s.confirmed) return toGenerating(s);
      // Script 1.3: a very short answer first gets the scene's sensory hint, once.
      if (a.short && !s.hinted && s.asked.length === 0) {
        return { ...s, phase: "followup", hinted: true, followUp: { id: HINT_FOLLOW_UP, text: getScene(sceneIdAt(s.index)).hint } };
      }
      if (a.followUp && !s.asked.includes(a.followUp.id)) {
        return { ...s, phase: "followup", followUp: a.followUp, asked: [...s.asked, a.followUp.id] };
      }
      if (a.confirmation) return { ...s, phase: "confirming", confirmation: a.confirmation };
      return toGenerating(s);
    }

    case "TURN_FAILED":
      // No follow-up this time: go on to the image.
      return s.phase === "checking" ? toGenerating(s) : s;

    case "CONFIRM":
      return s.phase === "confirming" ? toGenerating({ ...s, confirmation: null, confirmed: true }) : s;

    case "DISTRESS_RISK":
      return ["intro", "closing", "crisis", "done"].includes(s.phase) ? s : stopped(s, "crisis");

    case "IMAGE_READY":
      if (s.phase !== "generating") return s;
      return { ...s, journey: withImage(s.journey, sceneIdAt(s.index), a.url), phase: "reveal", revising: false };

    case "IMAGE_FAILED": {
      if (s.phase !== "generating") return s;
      const failures = s.failures + 1;
      if (failures < 2) return { ...s, failures, phase: "failed" };
      // Second failure: don't block the story. Keep the image we have (a failed correction),
      // otherwise continue with the base image.
      if (s.revising) return { ...dropCorrection(s), failures, phase: "reveal" };
      const id = sceneIdAt(s.index);
      const journey = s.journey.images[id] ? s.journey : withImage(s.journey, id, getScene(id).baseImage);
      return { ...s, failures, journey, phase: "reveal", revising: false };
    }

    case "KEEP_CURRENT":
      return s.phase === "failed" && s.revising ? { ...dropCorrection(s), phase: "reveal" } : s;

    case "RETRY":
      return s.phase === "failed" ? { ...s, phase: "generating", attempt: s.attempt + 1 } : s;

    case "REVISE":
      return s.phase === "reveal" && !s.revised ? { ...s, phase: "revising" } : s;

    case "CANCEL_REVISE":
      return s.phase === "revising" ? { ...s, phase: "reveal" } : s;

    case "NEXT":
      if (s.phase !== "reveal") return s;
      if (s.index >= SCENE_ORDER.length - 1) return { ...s, phase: "closing" };
      return { ...s, ...freshScene, index: s.index + 1, phase: "narration" };

    case "STOP":
      // Script 2.2: the person can stop at any time; go to the grounding close.
      if (["intro", "closing", "crisis", "done"].includes(s.phase)) return s;
      return stopped(s, "closing");

    case "FINISH":
      return s.phase === "closing" || s.phase === "crisis" ? { ...s, phase: "done" } : s;
  }
}

const PHASES: Phase[] = [
  "intro",
  "narration",
  "writing",
  "checking",
  "followup",
  "confirming",
  "generating",
  "failed",
  "reveal",
  "revising",
  "closing",
  "crisis",
  "done",
];

function validSnapshot(s: FlowSnapshot): boolean {
  return (
    Number.isInteger(s.index) &&
    s.index >= 0 &&
    s.index < SCENE_ORDER.length &&
    PHASES.includes(s.phase) &&
    typeof s.revised === "boolean" &&
    typeof s.revising === "boolean" &&
    // A follow-up or confirmation can only resume with its question.
    (s.phase !== "followup" || typeof s.followUp?.text === "string") &&
    (s.phase !== "confirming" || typeof s.confirmation === "string")
  );
}
