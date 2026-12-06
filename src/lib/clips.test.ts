import { describe, expect, it, vi } from "vitest";
import { newJourney, withAnswer, withImage } from "./journey";
import { createClipStore } from "./clips";

const FAL = (n: number) => `https://v3.fal.media/files/${n}.png`;

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage;
}

const ok = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));

describe("clip store", () => {
  const journey = withImage(withAnswer(withImage(withAnswer(newJourney(), "room", "oda"), "room", FAL(1)), "exit", "kapı"), "exit", FAL(2));

  it("asks for a scene's clip from the previous scene's image to this one, and keeps the url", async () => {
    const fetchFn = vi.fn(() => ok({ videoUrl: "https://v3.fal.media/exit.mp4" }));
    const store = createClipStore({ fetchFn, storage: memoryStorage() });
    await store.request(journey, "exit");
    const body = JSON.parse((fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body).toMatchObject({ sceneId: "exit", answer: "kapı", fromImageUrl: FAL(1), toImageUrl: FAL(2) });
    expect(store.load(journey.sessionId).exit).toBe("https://v3.fal.media/exit.mp4");
  });

  it("the first scene has no previous image", async () => {
    const fetchFn = vi.fn(() => ok({ videoUrl: "https://v3.fal.media/room.mp4" }));
    const store = createClipStore({ fetchFn, storage: memoryStorage() });
    await store.request(journey, "room");
    const body = JSON.parse((fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.fromImageUrl).toBeUndefined();
  });

  it("asks only once for the same scene", async () => {
    const fetchFn = vi.fn(() => ok({ videoUrl: "https://v3.fal.media/exit.mp4" }));
    const store = createClipStore({ fetchFn, storage: memoryStorage() });
    await Promise.all([store.request(journey, "exit"), store.request(journey, "exit")]);
    await store.request(journey, "exit");
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("skips a scene that fell back to a base image (no clip can start or end there)", async () => {
    const fetchFn = vi.fn(() => ok({ videoUrl: "x" }));
    const store = createClipStore({ fetchFn, storage: memoryStorage() });
    const j = withImage(journey, "exit", "/scenes/exit.webp");
    await store.request(j, "exit");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("a failed clip is remembered as missing, so the player shows the still image", async () => {
    const store = createClipStore({ fetchFn: () => Promise.resolve(new Response("{}", { status: 502 })), storage: memoryStorage() });
    await store.request(journey, "exit");
    expect(store.load(journey.sessionId).exit).toBeNull();
    expect(store.pending(journey.sessionId, "exit")).toBeUndefined();
  });
});

describe("clip store: corrections", () => {
  const base = withImage(withAnswer(withImage(withAnswer(newJourney(), "room", "oda"), "room", FAL(1)), "exit", "kapı"), "exit", FAL(2));
  const corrected = withImage(base, "exit", FAL(3));

  it("a corrected image gets its own clip; the latest one is what /result plays", async () => {
    let n = 0;
    const fetchFn = vi.fn(() => ok({ videoUrl: `https://v3.fal.media/exit-${++n}.mp4` }));
    const store = createClipStore({ fetchFn, storage: memoryStorage() });
    await store.request(base, "exit");
    await store.request(corrected, "exit");
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(store.clipFor(base.sessionId, "exit", FAL(3))).toBe("https://v3.fal.media/exit-2.mp4");
    expect(store.clipFor(base.sessionId, "exit", FAL(2))).toBeUndefined();
    expect(store.load(base.sessionId).exit).toBe("https://v3.fal.media/exit-2.mp4");
  });

  it("an older clip finishing late doesn't replace the corrected one", async () => {
    let release!: () => void;
    const slow = new Promise<void>((r) => (release = r));
    const fetchFn = vi.fn((_: unknown, init?: RequestInit) =>
      JSON.parse(init!.body as string).toImageUrl === FAL(2)
        ? slow.then(() => new Response(JSON.stringify({ videoUrl: "old.mp4" }), { status: 200 }))
        : ok({ videoUrl: "new.mp4" }),
    );
    const store = createClipStore({ fetchFn: fetchFn as unknown as typeof fetch, storage: memoryStorage() });
    const first = store.request(base, "exit");
    await store.request(corrected, "exit");
    release();
    await first;
    expect(store.load(base.sessionId).exit).toBe("new.mp4");
  });
});
