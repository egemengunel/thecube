import { describe, expect, it } from "vitest";
import type { Journey, SceneId } from "@/content/types";
import { STILL_SECONDS, buildReel, hasClips, journeyClips, nextClipToPreload, withStillFallback } from "./reel";

type WithClips = Journey & { clips?: Partial<Record<SceneId, string>> };
const j = (p: Partial<WithClips>): WithClips => ({ sessionId: "s", answers: {}, images: {}, ...p });

describe("journeyClips", () => {
  it("reads clips when Dev A stores them on the journey", () => {
    expect(journeyClips(j({ clips: { room: "https://v/room.mp4" } }))).toEqual({ room: "https://v/room.mp4" });
  });
  it("is empty when there are none", () => expect(journeyClips(j({}))).toEqual({}));
  it("ignores non-string values", () =>
    expect(journeyClips(j({ clips: { room: 5 as unknown as string } }))).toEqual({}));
});

describe("buildReel", () => {
  it("plays clips in scene order, not in insertion order", () => {
    const reel = buildReel(j({ clips: { desert: "d.mp4", room: "r.mp4" } }));
    expect(reel.map((x) => x.sceneId)).toEqual(["room", "desert"]);
    expect(reel.every((x) => x.kind === "clip")).toBe(true);
  });

  it("shows the scene's image when its clip is missing", () => {
    const reel = buildReel(j({ clips: { room: "r.mp4" }, images: { exit: "exit.png" } }));
    expect(reel[1]).toEqual({ sceneId: "exit", kind: "still", src: "exit.png", seconds: STILL_SECONDS });
  });

  it("keeps the image as the clip's poster", () => {
    const reel = buildReel(j({ clips: { room: "r.mp4" }, images: { room: "room.png" } }));
    expect(reel[0]).toEqual({ sceneId: "room", kind: "clip", src: "r.mp4", poster: "room.png" });
  });

  it("skips a scene with neither clip nor image", () => {
    expect(buildReel(j({ clips: { room: "r.mp4", horizon: "h.mp4" } })).map((x) => x.sceneId)).toEqual([
      "room",
      "horizon",
    ]);
  });

  it("a stopped journey only plays the scenes the person reached", () => {
    const reel = buildReel(
      j({ stopped: true, answers: { room: "beyaz" }, clips: { room: "r.mp4", horizon: "h.mp4" } }),
    );
    expect(reel.map((x) => x.sceneId)).toEqual(["room"]);
  });
});

describe("hasClips", () => {
  it("is false when there are only stills (video turned off)", () =>
    expect(hasClips(buildReel(j({ images: { room: "r.png" } })))).toBe(false));
  it("is true with at least one clip", () => expect(hasClips(buildReel(j({ clips: { room: "r.mp4" } })))).toBe(true));
});

describe("withStillFallback (a clip failed to load)", () => {
  const reel = buildReel(j({ clips: { room: "r.mp4", desert: "d.mp4" }, images: { room: "room.png" } }));

  it("turns the failed clip into its scene's still image", () => {
    expect(withStillFallback(reel, 0)[0]).toEqual({ sceneId: "room", kind: "still", src: "room.png", seconds: STILL_SECONDS });
  });
  it("drops the item when there is no image to fall back to", () => {
    expect(withStillFallback(reel, 1).map((x) => x.sceneId)).toEqual(["room"]);
  });
  it("does not mutate the original reel", () => {
    withStillFallback(reel, 0);
    expect(reel[0].kind).toBe("clip");
  });
});

describe("nextClipToPreload", () => {
  const reel = buildReel(
    j({ clips: { room: "r.mp4", desert: "d.mp4" }, images: { exit: "exit.png" } }),
  ); // room(clip) → exit(still) → desert(clip)

  it("finds the next clip, looking past stills", () => expect(nextClipToPreload(reel, 0)).toBe("d.mp4"));
  it("is null at the end", () => expect(nextClipToPreload(reel, 2)).toBeNull());
});
