import { describe, expect, it } from "vitest";
import { SCENE_ORDER } from "./types";
import { CLOSING_LINES, DISTRESS_CLOSING, OPENING_LINES, PHRASES, getScene, scenes } from "./scenes";

describe("scenes", () => {
  it("are in the agreed order", () => {
    expect(scenes.map((s) => s.id)).toEqual(SCENE_ORDER);
  });

  it.each(SCENE_ORDER)("%s is complete", (id) => {
    const s = getScene(id);
    expect(s.title.trim()).not.toBe("");
    expect(s.narration.trim()).not.toBe("");
    expect(s.questions.length).toBeGreaterThan(0);
    for (const q of s.questions) expect(q.trim()).not.toBe("");
    expect(s.hint.trim()).not.toBe("");
    expect(s.waiting.trim()).not.toBe("");
    expect(s.baseImage).toBe(`/scenes/${id}.webp`);
    expect(s.imageInstruction).toMatch(/^[\x20-\x7E]+$/); // plain English
  });

  it("never names the object as a cube in anything the guide says or the scenes ask for (rule 1.1)", () => {
    const all = [
      ...scenes.flatMap((s) => [s.title, s.narration, ...s.questions, s.hint, s.waiting, s.imageInstruction]),
      ...OPENING_LINES,
      ...CLOSING_LINES,
      DISTRESS_CLOSING,
      ...Object.values(PHRASES),
    ].join(" ").toLowerCase();
    expect(all).not.toContain("küp");
    expect(all).not.toContain("cube");
  });

  it("asks where the horse is before the walk to the desert's edge (scene 9 order)", () => {
    const q = getScene("horizon").questions;
    expect(q[0]).toBe("At nerede?");
    expect(q[1].startsWith("Yeniden yürümeye başlıyorsun.")).toBe(true);
  });

  it("finds the cube by id", () => {
    expect(getScene("cube").title).toBe("Cisim");
  });
});
