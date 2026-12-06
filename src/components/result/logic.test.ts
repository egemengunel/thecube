import { describe, expect, it, vi } from "vitest";
import type { Journey } from "@/content/types";
import { hasStory, requestAnalysis, shareLanding, splitParagraphs } from "./logic";

const journey = (answers: Journey["answers"]): Journey => ({ sessionId: "s1", answers, images: {} });

describe("splitParagraphs", () => {
  it("splits on blank lines, trims and drops empties", () => {
    expect(splitParagraphs("  Bir.  \n\n\n İki. \n\n  \n\nÜç.")).toEqual(["Bir.", "İki.", "Üç."]);
  });
  it("keeps a single paragraph whole", () => {
    expect(splitParagraphs("Tek satır\ndevam")).toEqual(["Tek satır\ndevam"]);
  });
  it("returns [] for blank input", () => {
    expect(splitParagraphs("  \n ")).toEqual([]);
  });
});

describe("hasStory", () => {
  it("is false for null", () => expect(hasStory(null)).toBe(false));
  it("is false without answers", () => expect(hasStory(journey({}))).toBe(false));
  it("is false when every answer is blank", () =>
    expect(hasStory(journey({ room: "  ", cube: "" }))).toBe(false));
  it("is true with one real answer", () =>
    expect(hasStory(journey({ room: " beyaz " }))).toBe(true));
});

describe("requestAnalysis", () => {
  const j = journey({ cube: "cam" });

  it("posts sessionId and answers and returns the analysis", async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ analysis: "Merhaba", distress: true }),
    });
    const result = await requestAnalysis(j, fetchFn as unknown as typeof fetch);
    expect(result).toEqual({ analysis: "Merhaba", distress: true });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe("/api/analysis");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ sessionId: "s1", answers: { cube: "cam" } });
  });

  it("throws on a non-OK response", async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) });
    await expect(requestAnalysis(j, fetchFn as unknown as typeof fetch)).rejects.toThrow();
  });

  it("throws when the body has no analysis text", async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ distress: false }) });
    await expect(requestAnalysis(j, fetchFn as unknown as typeof fetch)).rejects.toThrow();
  });

  it("treats a missing distress flag as false", async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ analysis: "x" }) });
    const result = await requestAnalysis(j, fetchFn as unknown as typeof fetch);
    expect(result.distress).toBe(false);
  });
});

describe("shareLanding", () => {
  const url = "https://kup.example";

  it("shares only the landing URL, never the answers", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const out = await shareLanding({ url, nav: { share } });
    expect(out).toBe("shared");
    const payload = share.mock.calls[0][0];
    expect(payload.url).toBe(url);
    expect(JSON.stringify(payload)).not.toMatch(/cam|answers/);
  });

  it("falls back to the clipboard when share is unavailable", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const out = await shareLanding({ url, nav: { clipboard: { writeText } } });
    expect(out).toBe("copied");
    expect(writeText).toHaveBeenCalledWith(url);
  });

  it("reports cancelled when the user dismisses the share sheet", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("dismissed", "AbortError"));
    expect(await shareLanding({ url, nav: { share } })).toBe("cancelled");
  });

  it("reports failed when nothing works", async () => {
    expect(await shareLanding({ url, nav: {} })).toBe("failed");
  });
});
