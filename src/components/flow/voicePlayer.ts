"use client";

import manifest from "@/content/voice-manifest.json";
import { clipFile, getClip, hashText, speechOf } from "@/content/voice";

const MUTE_KEY = "kup.muted";
const clips = (manifest as { clips: Record<string, string> }).clips;

/** Rough reading time, used when muted or when nothing can be played. */
const readingMs = (text: string) => Math.min(6000, 900 + text.length * 55);

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), resolve()), { once: true });
  });

class VoicePlayer {
  private audio: HTMLAudioElement | null = null;
  private current: AbortController | null = null;
  private listeners = new Set<() => void>();
  muted = false;

  constructor() {
    if (typeof window !== "undefined") this.muted = localStorage.getItem(MUTE_KEY) === "1";
  }

  /**
   * Call inside the "Başla" tap: iOS only lets an audio element play later
   * if it was started from a user gesture once.
   */
  unlock(firstClipId: string) {
    if (typeof window === "undefined") return;
    // Start the first clip inside the tap; the component that speaks it restarts it cleanly.
    const audio = (this.audio ??= new Audio());
    if (clips[firstClipId]) {
      audio.src = clipFile(firstClipId);
      audio.play().catch(() => {});
    }
    const warmUp = new SpeechSynthesisUtterance(" ");
    warmUp.volume = 0;
    window.speechSynthesis?.speak(warmUp);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    if (muted) this.stop();
    this.listeners.forEach((l) => l());
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  stop() {
    this.current?.abort();
    this.current = null;
    this.audio?.pause();
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }

  /**
   * Speaks one clip. Resolves `true` when it finished, `false` when it was interrupted
   * (by stop() or by another say()), so sequences know to stop.
   * Uses the generated mp3 when it matches the current text, otherwise the browser's
   * Turkish voice, otherwise just waits a reading-time pause.
   */
  async say(id: string): Promise<boolean> {
    const clip = getClip(id);
    const text = clip.text;
    this.stop();
    const controller = new AbortController();
    this.current = controller;
    const { signal } = controller;

    const pause = clip.pauseAfterMs ?? 0;
    if (this.muted) {
      await wait(readingMs(text) + pause, signal);
    } else {
      const spoken =
        (clips[id] === hashText(speechOf(clip)) && (await this.playFile(clipFile(id), signal))) ||
        (!signal.aborted && (await this.speakBrowser(text, signal)));
      if (!signal.aborted) await wait(spoken ? pause : readingMs(text) + pause, signal);
    }
    if (this.current === controller) this.current = null;
    return !signal.aborted;
  }

  /**
   * Speaks clips one after another, with `gapMs` of silence between them.
   * Stops when a clip is interrupted or `signal` aborts (aborting also silences the current clip).
   */
  async sayAll(ids: string[], gapMs = 0, signal?: AbortSignal): Promise<boolean> {
    const onAbort = () => this.stop();
    signal?.addEventListener("abort", onAbort, { once: true });
    try {
      for (let i = 0; i < ids.length; i++) {
        if (signal?.aborted || !(await this.say(ids[i]))) return false;
        if (gapMs && i < ids.length - 1) {
          await new Promise((r) => setTimeout(r, gapMs));
          if (signal?.aborted) return false;
        }
      }
      return true;
    } finally {
      signal?.removeEventListener("abort", onAbort);
    }
  }

  /**
   * Plays one file on the shared audio element. Each call uses its own listeners and only
   * removes its own: an interrupted clip's late play() rejection must never touch the next
   * clip's "ended" handler (that froze the guide after the first line).
   */
  private playFile(src: string, signal: AbortSignal): Promise<boolean> {
    return new Promise((resolve) => {
      const audio = (this.audio ??= new Audio());
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        audio.removeEventListener("ended", onEnded);
        audio.removeEventListener("error", onError);
        signal.removeEventListener("abort", onAbort);
        resolve(ok);
      };
      const onEnded = () => finish(true);
      const onError = () => finish(false);
      const onAbort = () => {
        audio.pause();
        finish(false);
      };
      audio.addEventListener("ended", onEnded);
      audio.addEventListener("error", onError);
      signal.addEventListener("abort", onAbort, { once: true });
      audio.src = src;
      audio.play().catch(() => finish(false));
    });
  }

  private speakBrowser(text: string, signal: AbortSignal): Promise<boolean> {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    const voice = turkishVoice();
    if (!synth || !voice) return Promise.resolve(false);
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.9;
      u.onend = () => resolve(true);
      u.onerror = () => resolve(false);
      signal.addEventListener("abort", () => (synth.cancel(), resolve(false)), { once: true });
      synth.speak(u);
    });
  }
}

// Chrome fills getVoices() asynchronously; keep the Turkish one once it shows up.
let trVoice: SpeechSynthesisVoice | undefined;
function turkishVoice(): SpeechSynthesisVoice | undefined {
  if (!trVoice && typeof window !== "undefined" && window.speechSynthesis) {
    trVoice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("tr"));
  }
  return trVoice;
}
if (typeof window !== "undefined" && window.speechSynthesis) {
  window.speechSynthesis.addEventListener?.("voiceschanged", () => {
    trVoice = undefined;
    turkishVoice();
  });
}

export const voice = new VoicePlayer();
