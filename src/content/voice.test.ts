import { describe, expect, it } from "vitest";
import { scenes } from "./scenes";
import { clipFile, hashText, narrationClipId, questionClipId, voiceClips, WELCOME_ID, CLOSING_ID } from "./voice";

describe("voice clips", () => {
  const clips = voiceClips();

  it("starts with the welcome and ends with the closing line", () => {
    expect(clips[0].id).toBe(WELCOME_ID);
    expect(clips.at(-1)!.id).toBe(CLOSING_ID);
    expect(clips.at(-1)!.text).toBe("Gördüklerini aklında tut.");
  });

  it("has one clip per narration line and per question, in order", () => {
    const expected = scenes.reduce(
      (n, s) => n + s.narration.split("\n").length + s.questions.length,
      2,
    );
    expect(clips.length).toBe(expected);
    expect(clips.find((c) => c.id === narrationClipId("room", 0))!.text).toBe("Bir an dur.");
    expect(clips.find((c) => c.id === questionClipId("cube", 1))!.text).toBe("Neyden yapılmış, ne renk?");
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
