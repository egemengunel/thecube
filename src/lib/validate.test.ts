import { describe, expect, it } from "vitest";
import { parseAnalysisRequest, parseSceneRequest } from "./validate";

const ok = { sessionId: "s1", sceneId: "cube", answer: "  siyah taş bir küp  " };

describe("parseSceneRequest", () => {
  it("accepts a valid body and trims the answer", () => {
    const r = parseSceneRequest({ ...ok, previousImageUrl: "https://v3.fal.media/x.png" });
    expect(r).toEqual({
      ok: true,
      value: { sessionId: "s1", sceneId: "cube", answer: "siyah taş bir küp", previousImageUrl: "https://v3.fal.media/x.png" },
    });
  });

  it.each([
    ["unknown scene", { ...ok, sceneId: "moon" }],
    ["empty answer", { ...ok, answer: "   " }],
    ["too long answer", { ...ok, answer: "a".repeat(1001) }],
    ["missing session", { sceneId: "cube", answer: "x" }],
    ["not an object", "hello"],
  ])("rejects %s", (_name, body) => {
    expect(parseSceneRequest(body).ok).toBe(false);
  });

  it("accepts exactly 1000 characters", () => {
    expect(parseSceneRequest({ ...ok, answer: "a".repeat(1000) }).ok).toBe(true);
  });

  it.each(["/scenes/room.webp", "http://v3.fal.media/x.png", "https://evil.example.com/x.png", "javascript:alert(1)"])(
    "drops a previousImageUrl that isn't a generated image: %s",
    (url) => {
      const r = parseSceneRequest({ ...ok, previousImageUrl: url });
      expect(r.ok && r.value.previousImageUrl).toBeUndefined();
    },
  );

  it("drops a non-string previousImageUrl", () => {
    const r = parseSceneRequest({ ...ok, previousImageUrl: 42 });
    expect(r.ok && r.value.previousImageUrl).toBeUndefined();
  });
});

describe("parseAnalysisRequest", () => {
  it("accepts known scenes with string answers", () => {
    const r = parseAnalysisRequest({ sessionId: "s1", answers: { room: "aydınlık", cube: "cam" } });
    expect(r).toEqual({ ok: true, value: { sessionId: "s1", answers: { room: "aydınlık", cube: "cam" } } });
  });

  it("rejects missing answers or unknown scene keys", () => {
    expect(parseAnalysisRequest({ sessionId: "s1" }).ok).toBe(false);
    expect(parseAnalysisRequest({ sessionId: "s1", answers: { moon: "x" } }).ok).toBe(false);
    expect(parseAnalysisRequest({ sessionId: "s1", answers: {} }).ok).toBe(false);
  });
});
