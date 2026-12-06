import { describe, expect, it } from "vitest";
import { SCENE_ORDER } from "./types";
import { getScene, scenes } from "./scenes";

describe("scenes", () => {
  it("are in the agreed order", () => {
    expect(scenes.map((s) => s.id)).toEqual(SCENE_ORDER);
  });

  it.each(SCENE_ORDER)("%s is complete", (id) => {
    const s = getScene(id);
    expect(s.title.trim()).not.toBe("");
    expect(s.narration.trim()).not.toBe("");
    expect(s.questions.length).toBeGreaterThan(0);
    for (const q of s.questions) expect(q.trim().endsWith("?")).toBe(true);
    expect(s.baseImage).toBe(`/scenes/${id}.webp`);
    expect(s.imageInstruction).toMatch(/^[\x20-\x7E]+$/); // plain English
  });

  it("finds the cube by id", () => {
    expect(getScene("cube").title).toBe("Küp");
  });
});
