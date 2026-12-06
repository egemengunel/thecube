import { SCENE_CARDS } from "@/lib/ai/scene-cards";
import { describe, expect, it } from "vitest";
import { CLOSING_LINES, OPENING_LINES, PHRASES, scenes } from "./scenes";
import {
  followUpClipId,
  clipFile,
  getClip,
  hashText,
  narrationClipId,
  phraseClipId,
  questionClipId,
  speechOf,
  voiceClips,
} from "./voice";

describe("voice clips", () => {
  const clips = voiceClips();

  it("starts with the opening and covers every spoken line once", () => {
    expect(clips[0].text).toBe("Birazdan seninle kısa bir hayal oyunu oynayacağız.");
    const expected =
      OPENING_LINES.length +
      scenes.reduce((n, s) => n + s.narration.split("\n").length + s.questions.length + 2, 0) +
      CLOSING_LINES.length +
      1 +
      Object.keys(PHRASES).length +
      Object.values(SCENE_CARDS).reduce((n, c) => n + c.fields.filter((f) => f.followUp).length, 0);
    expect(clips.length).toBe(expected);
  });

  it("finds clips by scene, line and phrase", () => {
    expect(getClip(narrationClipId("room", 1)).text).toBe("Kendini bembeyaz bir odada buluyorsun.");
    expect(getClip(questionClipId("cube", 0)).text).toBe("Bu cismi anlat.");
    expect(phraseClipId("dontKnow")).toBe("phrase-dont-know");
    expect(getClip(phraseClipId("revise")).text).toContain("Değiştirmek istediğin tek bir şey");
  });

  it("has a clip for each of Dev C's follow-up questions", () => {
    expect(getClip(followUpClipId("room.light")).text).toBe("Odada ışık nasıl?");
    expect(followUpClipId("exit.exit_form")).toBe("followup-exit-exit-form");
  });

  it("keeps a silence after the breathing line, outside the spoken text", () => {
    const breath = clips.find((c) => c.text === "Birlikte üç nefes alalım…")!;
    expect(breath.pauseAfterMs).toBe(12000);
    expect(speechOf(breath)).toBe("Birlikte üç nefes alalım…");
  });

  it("has unique, file-safe ids", () => {
    const ids = clips.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
    expect(clipFile("cube-q1")).toBe("/audio/cube-q1.mp3");
  });

  it("hashes text stably and changes when the text changes", () => {
    expect(hashText("Ne renk?")).toBe(hashText("Ne renk?"));
    expect(hashText("Ne renk?")).not.toBe(hashText("Ne renk"));
    expect(hashText("ş")).toMatch(/^[0-9a-f]{8}$/);
  });
});
