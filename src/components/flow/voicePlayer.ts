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
    // Start the first clip right away; the component that speaks it restarts it cleanly.
    const audio = (this.audio ??= new Audio());
    audio.src = clipFile(firstClipId);
    audio.play().catch(() => {});
    window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));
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
   * Speaks one clip and resolves when it has finished (or was stopped).
   * Uses the generated mp3 when it matches the current text, otherwise the browser's
   * Turkish voice, otherwise just waits a reading-time pause.
   */
  async say(id: string): Promise<void> {
    const clip = getClip(id);
    const text = clip.text;
    this.stop();
    const controller = new AbortController();
    this.current = controller;
    const { signal } = controller;

    if (this.muted) return wait(readingMs(text) + (clip.pauseAfterMs ?? 0), signal);
    const spoken =
      (clips[id] === hashText(speechOf(clip)) && (await this.playFile(clipFile(id), signal))) ||
      (!signal.aborted && (await this.speakBrowser(text, signal)));
    if (signal.aborted) return;
    return wait(spoken ? (clip.pauseAfterMs ?? 0) : readingMs(text) + (clip.pauseAfterMs ?? 0), signal);
  }

  /** Speaks clips one after another, with `gapMs` of silence after each. */
  async sayAll(ids: string[], gapMs = 0, signal?: AbortSignal): Promise<void> {
    for (const id of ids) {
      if (signal?.aborted) return;
      await this.say(id);
      if (gapMs && !signal?.aborted) await new Promise((r) => setTimeout(r, gapMs));
    }
  }

  private playFile(src: string, signal: AbortSignal): Promise<boolean> {
    return new Promise((resolve) => {
      const audio = (this.audio ??= new Audio());
      const done = (ok: boolean) => {
        audio.onended = audio.onerror = null;
        resolve(ok);
      };
      audio.onended = () => done(true);
      audio.onerror = () => done(false);
      signal.addEventListener("abort", () => (audio.pause(), done(true)), { once: true });
      audio.src = src;
      audio.play().catch(() => done(false));
    });
  }

  private speakBrowser(text: string, signal: AbortSignal): Promise<boolean> {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    const voice = synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith("tr"));
    if (!synth || !voice) return Promise.resolve(false);
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.9;
      u.onend = () => resolve(true);
      u.onerror = () => resolve(false);
      signal.addEventListener("abort", () => (synth.cancel(), resolve(true)), { once: true });
      synth.speak(u);
    });
  }
}

export const voice = new VoicePlayer();
