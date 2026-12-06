import { describe, expect, it } from "vitest";
import type { Journey } from "@/content/types";
import { resultMode } from "./resultMode";

const j = (p: Partial<Journey>): Journey => ({ sessionId: "s", answers: {}, images: {}, ...p });

describe("resultMode", () => {
  it("is empty for no journey", () => expect(resultMode(null)).toBe("empty"));
  it("is empty when there are no answers and no images", () =>
    expect(resultMode(j({}))).toBe("empty"));
  it("is empty when every answer is blank", () =>
    expect(resultMode(j({ answers: { room: "  " } }))).toBe("empty"));
  it("is full with one real answer", () =>
    expect(resultMode(j({ answers: { room: "beyaz" } }))).toBe("full"));
  it("is full with an image even if the answers are blank", () =>
    expect(resultMode(j({ images: { room: "https://fal.media/x.png" } }))).toBe("full"));
  it("is stopped when the person chose to stop, even with answers", () =>
    expect(resultMode(j({ stopped: true, answers: { room: "beyaz" } }))).toBe("stopped"));
  it("is stopped (no reading) for risk", () =>
    expect(resultMode(j({ stopped: true, distress: "risk", answers: { room: "beyaz" } }))).toBe("stopped"));
  it("is stopped when the person stopped before answering anything", () =>
    expect(resultMode(j({ stopped: true }))).toBe("stopped"));
});
