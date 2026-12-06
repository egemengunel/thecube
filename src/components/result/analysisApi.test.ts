import { describe, expect, it, vi } from "vitest";
import type { Journey } from "@/content/types";
import {
  getAnalysis,
  loadCachedAnalysis,
  requestAnalysis,
  saveCachedAnalysis,
  splitParagraphs,
} from "./analysisApi";

const journey: Journey = { sessionId: "s1", answers: { cube: "cam" }, images: {} };

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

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

describe("requestAnalysis", () => {
  it("posts sessionId and answers and returns the analysis", async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ analysis: "Merhaba", distress: true }),
    });
    const result = await requestAnalysis(journey, fetchFn as unknown as typeof fetch);
    expect(result).toEqual({ analysis: "Merhaba", distress: true });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe("/api/analysis");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ sessionId: "s1", answers: { cube: "cam" } });
  });

  it("throws on a non-OK response", async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) });
    await expect(requestAnalysis(journey, fetchFn as unknown as typeof fetch)).rejects.toThrow();
  });

  it("throws when the body has no analysis text", async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ distress: false }) });
    await expect(requestAnalysis(journey, fetchFn as unknown as typeof fetch)).rejects.toThrow();
  });

  it("treats a missing distress flag as false", async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ analysis: "x" }) });
    expect((await requestAnalysis(journey, fetchFn as unknown as typeof fetch)).distress).toBe(false);
  });
});

describe("analysis cache (the API allows only 3 analyses per session)", () => {
  it("returns null when nothing is cached", () => {
    expect(loadCachedAnalysis("s1", memoryStorage())).toBeNull();
  });

  it("returns what was saved for the same session", () => {
    const s = memoryStorage();
    saveCachedAnalysis("s1", { analysis: "Metin", distress: true }, s);
    expect(loadCachedAnalysis("s1", s)).toEqual({ analysis: "Metin", distress: true });
  });

  it("does not return another session's analysis", () => {
    const s = memoryStorage();
    saveCachedAnalysis("s1", { analysis: "Metin", distress: false }, s);
    expect(loadCachedAnalysis("s2", s)).toBeNull();
  });

  it("ignores corrupt cache entries", () => {
    const s = memoryStorage();
    saveCachedAnalysis("s1", { analysis: "Metin", distress: false }, s);
    for (let i = 0; i < s.length; i++) s.setItem(s.key(i)!, "{bozuk");
    expect(loadCachedAnalysis("s1", s)).toBeNull();
  });

  it("is a no-op without storage (server render)", () => {
    expect(() => saveCachedAnalysis("s1", { analysis: "x", distress: false }, undefined)).not.toThrow();
    expect(loadCachedAnalysis("s1", undefined)).toBeNull();
  });
});

describe("getAnalysis", () => {
  const ok = () =>
    vi.fn().mockResolvedValue({ ok: true, json: async () => ({ analysis: "A", distress: false }) });

  it("uses the cache and does not call the API again", async () => {
    const s = memoryStorage();
    saveCachedAnalysis("s1", { analysis: "Önceki", distress: true }, s);
    const fetchFn = ok();
    expect(await getAnalysis(journey, { fetchFn, storage: s })).toEqual({ analysis: "Önceki", distress: true });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("calls the API once for two concurrent requests (StrictMode double mount) and caches", async () => {
    const s = memoryStorage();
    const fetchFn = ok();
    const j = { ...journey, sessionId: "concurrent" };
    const [a, b] = await Promise.all([getAnalysis(j, { fetchFn, storage: s }), getAnalysis(j, { fetchFn, storage: s })]);
    expect(a).toEqual(b);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(loadCachedAnalysis("concurrent", s)).toEqual({ analysis: "A", distress: false });
  });

  it("lets a retry call the API again after a failure", async () => {
    const s = memoryStorage();
    const j = { ...journey, sessionId: "retry" };
    const fail = vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => ({}) });
    await expect(getAnalysis(j, { fetchFn: fail, storage: s })).rejects.toThrow();
    const fetchFn = ok();
    expect((await getAnalysis(j, { fetchFn, storage: s })).analysis).toBe("A");
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
