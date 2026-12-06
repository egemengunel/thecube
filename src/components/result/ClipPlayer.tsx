"use client";

// The scenes as one continuous walk: Dev C's clips back to back in one player (spec, /api/clip).
// Each clip's last frame is the next clip's first frame; two stacked <video> elements take turns
// so the next clip is already loaded when the current one ends. A scene without a clip shows its
// still image for a few seconds instead.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SCENE_ORDER, type Journey, type SceneId } from "@/content/types";
import { getScene } from "@/content/scenes";
import { clips } from "@/lib/clips";

const STILL_MS = 3000;
// A clip still rendering when its turn comes: wait this long before showing the still instead.
const WAIT_FOR_CLIP_MS = 45000;

type Shown = { kind: "video"; slot: 0 | 1; scene: SceneId } | { kind: "image"; scene: SceneId } | null;

export function ClipPlayer({ journey }: { journey: Journey }) {
  const { sessionId } = journey;
  const scenes = SCENE_ORDER.filter((id) => journey.images[id]);
  const saved = useSyncExternalStore(
    (l) => clips.subscribe(l),
    () => JSON.stringify(clips.load(sessionId)),
    () => "{}",
  );
  const anyClip = scenes.some((id) => typeof JSON.parse(saved)[id] === "string" || clips.pending(sessionId, id));

  const slots = [useRef<HTMLVideoElement>(null), useRef<HTMLVideoElement>(null)] as const;
  const [shown, setShown] = useState<Shown>(null);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [muted, setMuted] = useState(false);
  const run = useRef<AbortController | null>(null);

  useEffect(() => () => run.current?.abort(), []);

  if (!anyClip) return null;

  async function urlFor(id: SceneId, signal: AbortSignal, wait: boolean): Promise<string | null> {
    const now = clips.load(sessionId)[id];
    if (now !== undefined) return now;
    const pending = clips.pending(sessionId, id);
    if (!pending || !wait) return null;
    setWaiting(true);
    await Promise.race([pending, sleep(WAIT_FOR_CLIP_MS, signal)]);
    setWaiting(false);
    return clips.load(sessionId)[id] ?? null;
  }

  async function play() {
    run.current?.abort();
    const controller = new AbortController();
    run.current = controller;
    const { signal } = controller;
    setPlaying(true);
    let slot: 0 | 1 = 0;
    for (let i = 0; i < scenes.length && !signal.aborted; i++) {
      const id = scenes[i];
      const url = await urlFor(id, signal, true);
      if (signal.aborted) return;
      const video = slots[slot].current;
      if (url && video) {
        setSource(video, url);
        setShown({ kind: "video", slot, scene: id });
        // Load the next clip in the other player while this one plays.
        const next = scenes[i + 1] && clips.load(sessionId)[scenes[i + 1]];
        const other = slots[slot === 0 ? 1 : 0].current;
        if (next && other) setSource(other, next);
        const ended = await playToEnd(video, signal);
        if (ended) slot = slot === 0 ? 1 : 0;
        else {
          setShown({ kind: "image", scene: id });
          await sleep(STILL_MS, signal);
        }
      } else {
        setShown({ kind: "image", scene: id });
        await sleep(STILL_MS, signal);
      }
    }
    if (!signal.aborted) setPlaying(false);
  }

  const current = shown?.scene ?? scenes[0];
  const still = journey.images[current];

  return (
    <section aria-label="Yolculuğun" className="px-6">
      <div className="relative mx-auto aspect-[9/16] w-full max-w-sm overflow-hidden rounded-3xl bg-dusk-900 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {still && <img src={still} alt={getScene(current).title} className="absolute inset-0 h-full w-full object-cover" />}
        {([0, 1] as const).map((n) => (
          <video
            key={n}
            ref={slots[n]}
            playsInline
            preload="auto"
            muted={muted}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              shown?.kind === "video" && shown.slot === n ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}

        <p className="absolute left-4 top-4 rounded-full bg-black/30 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-white/85 backdrop-blur">
          {getScene(current).title}
        </p>
        {playing && (
          <button
            onClick={() => setMuted(!muted)}
            aria-label={muted ? "Sesi aç" : "Sesi kapat"}
            className="absolute right-4 top-4 rounded-full bg-black/30 px-3 py-1 text-xs text-white/85 backdrop-blur"
          >
            {muted ? "Ses kapalı" : "Ses açık"}
          </button>
        )}
        {waiting && (
          <p className="absolute inset-x-0 bottom-6 animate-pulse text-center font-serif text-lg text-white">…</p>
        )}
        {!playing && (
          <button
            onClick={play}
            className="absolute inset-0 flex items-center justify-center bg-black/25 font-serif text-2xl text-white"
          >
            <span className="rounded-full bg-white/90 px-6 py-3 text-base font-medium text-dusk-900">
              {shown ? "Tekrar izle" : "Yolculuğunu izle"}
            </span>
          </button>
        )}
      </div>
    </section>
  );
}

/** Loads a clip into a player unless it already holds it (preloaded). */
function setSource(video: HTMLVideoElement, url: string) {
  if (video.src === url) return;
  video.src = url;
  video.load();
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), resolve()), { once: true });
  });
}

/** Plays a clip to its end. false = it couldn't play (show the still instead) or was stopped. */
function playToEnd(video: HTMLVideoElement, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    const done = (ok: boolean) => {
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", onError);
      resolve(ok);
    };
    const onEnded = () => done(true);
    const onError = () => done(false);
    video.addEventListener("ended", onEnded);
    video.addEventListener("error", onError);
    signal.addEventListener("abort", () => (video.pause(), done(false)), { once: true });
    video.currentTime = 0;
    video.play().catch(() => done(false));
  });
}
