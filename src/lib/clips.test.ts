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
