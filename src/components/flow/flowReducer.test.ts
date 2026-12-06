import { describe, expect, it } from "vitest";
import { SCENE_ORDER } from "@/content/types";
import { getScene } from "@/content/scenes";
import { newJourney, withAnswer, withImage } from "@/lib/journey";
import { flowReducer, initFlow, snapshotOf, type FlowState } from "./flowReducer";

function run(s: FlowState, ...actions: Parameters<typeof flowReducer>[1][]) {
  return actions.reduce(flowReducer, s);
}

describe("flowReducer", () => {
  it("starts at the intro", () => {
    const s = initFlow(null);
    expect(s.phase).toBe("intro");
    expect(s.index).toBe(0);
  });

  it("walks through one scene", () => {
    let s = run(initFlow(null), { type: "BEGIN" });
    expect(s.phase).toBe("narration");
    s = run(s, { type: "NARRATION_DONE" });
    expect(s.phase).toBe("writing");
    s = run(s, { type: "SUBMIT", answer: "aydınlık bir oda" });
    expect(s.phase).toBe("generating");
    expect(s.journey.answers.room).toBe("aydınlık bir oda");
    s = run(s, { type: "IMAGE_READY", url: "https://v3.fal.media/room.png" });
    expect(s.phase).toBe("reveal");
    expect(s.journey.images.room).toBe("https://v3.fal.media/room.png");
    s = run(s, { type: "NEXT" });
    expect(s.phase).toBe("narration");
    expect(s.index).toBe(1);
  });

  it("ignores an empty submit", () => {
    const s = run(initFlow(null), { type: "BEGIN" }, { type: "NARRATION_DONE" }, { type: "SUBMIT", answer: "   " });
    expect(s.phase).toBe("writing");
  });

  it("offers a retry after the first failure", () => {
    const s = run(initFlow(null), { type: "BEGIN" }, { type: "NARRATION_DONE" }, { type: "SUBMIT", answer: "x" }, { type: "IMAGE_FAILED" });
    expect(s.phase).toBe("failed");
    expect(run(s, { type: "RETRY" }).phase).toBe("generating");
  });

  it("generation failure after retry continues with the base image", () => {
    const s = run(
      initFlow(null),
      { type: "BEGIN" },
      { type: "NARRATION_DONE" },
      { type: "SUBMIT", answer: "x" },
      { type: "IMAGE_FAILED" },
      { type: "RETRY" },
      { type: "IMAGE_FAILED" },
    );
    expect(s.phase).toBe("reveal");
    expect(s.journey.images.room).toBe(getScene("room").baseImage);
  });

  it("goes through the closing after the last scene, then finishes", () => {
    let j = newJourney();
    for (const id of SCENE_ORDER.slice(0, -1)) j = withImage(withAnswer(j, id, "x"), id, "u");
    let s = run(initFlow(j), { type: "NARRATION_DONE" }, { type: "SUBMIT", answer: "deniz" }, { type: "IMAGE_READY", url: "u" });
    expect(s.index).toBe(SCENE_ORDER.length - 1);
    s = run(s, { type: "NEXT" });
    expect(s.phase).toBe("closing");
    expect(run(s, { type: "FINISH" }).phase).toBe("done");
  });

  const revealed = () =>
    run(initFlow(null), { type: "BEGIN" }, { type: "NARRATION_DONE" }, { type: "SUBMIT", answer: "loş bir oda" }, { type: "IMAGE_READY", url: "https://v3.fal.media/1.png" });

  it("allows exactly one correction per scene", () => {
    let s = run(revealed(), { type: "REVISE" });
    expect(s.phase).toBe("revising");
    s = run(s, { type: "SUBMIT", answer: "ışık sarı olsun" });
    expect(s.phase).toBe("generating");
    expect(s.journey.answers.room).toBe("loş bir oda\nDüzeltme: ışık sarı olsun");
    expect(s.revising).toBe(true);
    s = run(s, { type: "IMAGE_READY", url: "https://v3.fal.media/2.png" });
    expect(s.journey.images.room).toBe("https://v3.fal.media/2.png");
    expect(run(s, { type: "REVISE" }).phase).toBe("reveal");
  });

  it("a failed correction drops its text so the analysis doesn't read a change that wasn't drawn", () => {
    const s = run(revealed(), { type: "REVISE" }, { type: "SUBMIT", answer: "x" }, { type: "IMAGE_FAILED" }, { type: "RETRY" }, { type: "IMAGE_FAILED" });
    expect(s.journey.answers.room).toBe("loş bir oda");
  });

  it("after a failed correction the person can keep the current image", () => {
    const s = run(revealed(), { type: "REVISE" }, { type: "SUBMIT", answer: "x" }, { type: "IMAGE_FAILED" }, { type: "KEEP_CURRENT" });
    expect(s.phase).toBe("reveal");
    expect(s.journey.images.room).toBe("https://v3.fal.media/1.png");
    expect(s.journey.answers.room).toBe("loş bir oda");
  });

  it("cancelling a correction returns to the reveal", () => {
    expect(run(revealed(), { type: "REVISE" }, { type: "CANCEL_REVISE" }).phase).toBe("reveal");
  });

  it("a failed correction keeps the first image", () => {
    const s = run(revealed(), { type: "REVISE" }, { type: "SUBMIT", answer: "x" }, { type: "IMAGE_FAILED" }, { type: "RETRY" }, { type: "IMAGE_FAILED" });
    expect(s.phase).toBe("reveal");
    expect(s.journey.images.room).toBe("https://v3.fal.media/1.png");
  });

  it("the next scene starts with a fresh correction allowance", () => {
    const s = run(revealed(), { type: "NEXT" });
    expect(s.revised).toBe(false);
    expect(s.revising).toBe(false);
  });

  it("stopping mid-flow goes to the closing and marks the journey as stopped", () => {
    const s = run(initFlow(null), { type: "BEGIN" }, { type: "NARRATION_DONE" }, { type: "STOP" });
    expect(s.phase).toBe("closing");
    expect(s.journey.stopped).toBe(true);
    expect(run(s, { type: "FINISH" }).phase).toBe("done");
  });

  it("can't stop before starting or after the closing", () => {
    expect(run(initFlow(null), { type: "STOP" }).phase).toBe("intro");
  });

  it("a stopped journey resumes as done", () => {
    const j = { ...withAnswer(newJourney(), "room", "x"), stopped: true };
    expect(initFlow(j).phase).toBe("done");
  });

  describe("refresh with a saved flow snapshot", () => {
    const at = (s: FlowState) => initFlow(s.journey, snapshotOf(s));

    it("resumes the grounding close instead of skipping it", () => {
      let j = newJourney();
      for (const id of SCENE_ORDER) j = withImage(withAnswer(j, id, "x"), id, "u");
      const closing: FlowState = { ...initFlow(j), index: SCENE_ORDER.length - 1, phase: "closing" };
      expect(at(closing).phase).toBe("closing");
    });

    it("resumes the closing of a stopped journey", () => {
      const s = run(initFlow(null), { type: "BEGIN" }, { type: "STOP" });
      expect(at(s).phase).toBe("closing");
    });

    it("resumes a reveal with its correction allowance", () => {
      const s = at(revealed());
      expect(s.phase).toBe("reveal");
      expect(s.index).toBe(0);
      expect(s.revised).toBe(false);
    });

    it("resumes a correction in progress as a correction", () => {
      const s = at(run(revealed(), { type: "REVISE" }, { type: "SUBMIT", answer: "sarı ışık" }));
      expect(s.phase).toBe("generating");
      expect(s.revising).toBe(true);
      expect(s.revised).toBe(true);
    });

    it("ignores a snapshot from another session", () => {
      const s = initFlow(newJourney(), { ...snapshotOf(revealed()), sessionId: "other" });
      expect(s.phase).toBe("intro");
    });
  });

  it("resumes a saved journey at the next unanswered scene", () => {
    let j = newJourney();
    for (const id of SCENE_ORDER.slice(0, 3)) j = withImage(withAnswer(j, id, "x"), id, "u");
    const s = initFlow(j);
    expect(s.index).toBe(3);
    expect(s.phase).toBe("narration");
  });

  it("resumes an answered scene without an image by generating again", () => {
    const j = withAnswer(newJourney(), "room", "x");
    const s = initFlow(j);
    expect(s.index).toBe(0);
    expect(s.phase).toBe("generating");
  });

  it("a complete journey resumes as done", () => {
    let j = newJourney();
    for (const id of SCENE_ORDER) j = withImage(withAnswer(j, id, "x"), id, "u");
    expect(initFlow(j).phase).toBe("done");
  });
});
