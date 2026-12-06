import { afterEach, beforeEach, describe, expect, it } from "vitest";

/** Minimal stand-in for HTMLAudioElement: play() settles when the test says so. */
class FakeAudio extends EventTarget {
  static last: FakeAudio;
  src = "";
  paused = true;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  /** Pending play() calls, oldest first: like a browser, play() settles later. */
  plays: { resolve: () => void; reject: (e: Error) => void }[] = [];
  constructor() {
    super();
    FakeAudio.last = this;
  }
  play() {
    this.paused = false;
    return new Promise<void>((resolve, reject) => this.plays.push({ resolve, reject }));
  }
  pause() {
    this.paused = true;
  }
  end() {
    this.paused = true;
    this.onended?.();
    this.dispatchEvent(new Event("ended"));
  }
}

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("voice player", () => {
  beforeEach(() => {
    (globalThis as unknown as { Audio: typeof FakeAudio }).Audio = FakeAudio;
  });
  afterEach(() => {
    delete (globalThis as unknown as { Audio?: unknown }).Audio;
  });

  it("an interrupted clip's late play() rejection doesn't stop the next clip from finishing", async () => {
    const { voice } = await import("./voicePlayer");

    const first = voice.say("opening-0");
    const second = voice.say("opening-0"); // interrupts the first (e.g. React dev double-run, or a skip)
    const audio = FakeAudio.last;
    const [firstPlay, secondPlay] = audio.plays.slice(-2);

    secondPlay.resolve(); // the second clip starts playing…
    firstPlay.reject(new Error("AbortError")); // …and only then the browser rejects the interrupted first play()
    await tick();
    audio.end(); // the second clip plays to the end

    expect(await first).toBe(false);
    expect(await second).toBe(true);
  });
});
