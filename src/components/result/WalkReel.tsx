"use client";

import { useEffect, useRef, useState } from "react";
import type { Journey } from "@/content/types";
import { getScene } from "@/content/scenes";
import { buildReel, hasClips, nextClipToPreload, withStillFallback, type ReelItem } from "./reel";

/** How many clips come before `index`: clip k always plays in video slot k % 2. */
const clipOrdinal = (reel: ReelItem[], index: number) =>
  reel.slice(0, index).filter((x) => x.kind === "clip").length;

/**
 * The scene clips from /api/clip as one continuous walk. Two stacked <video> elements act as one
 * player: one plays while the other preloads the next clip, so there is no gap between scenes.
 * A failed or missing clip shows that scene's still image for a few seconds instead.
 */
export function WalkReel({ journey }: { journey: Journey }) {
  const [reel, setReel] = useState(() => buildReel(journey));
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const videoA = useRef<HTMLVideoElement>(null);
  const videoB = useRef<HTMLVideoElement>(null);
  const videos = [videoA, videoB];

  const item = reel[index];
  const finished = started && !item;
  const k = clipOrdinal(reel, index);
  const next = nextClipToPreload(reel, index);
  const slots: [string | null, string | null] = [null, null];
  let active: 0 | 1 | null = null;
  if (item?.kind === "clip") {
    active = (k % 2) as 0 | 1;
    slots[active] = item.src;
    slots[(1 - active) as 0 | 1] = next;
  } else {
    slots[(k % 2) as 0 | 1] = next; // next clip loads while the still is shown
  }

  // Play the current clip, or hold the still for a few seconds.
  useEffect(() => {
    if (!started || !item) return;
    if (item.kind === "still") {
      const t = setTimeout(() => setIndex((i) => i + 1), item.seconds * 1000);
      return () => clearTimeout(t);
    }
    const el = (active === 1 ? videoB : videoA).current;
    if (!el) return;
    el.currentTime = 0;
    el.play().catch(() => {
      // A clip that already failed while preloading never fires onError again.
      if (el.error) setReel((r) => withStillFallback(r, index));
    });
  }, [started, item, index, active]);

  if (!hasClips(reel)) return null; // video turned off: the story cards below already show the images

  const onEnded = (slot: 0 | 1) => {
    if (slot === active) setIndex((i) => i + 1);
  };
  const onError = (slot: 0 | 1) => {
    if (slot === active) setReel((r) => withStillFallback(r, index));
  };

  const restart = () => {
    setReel(buildReel(journey));
    setIndex(0);
    setStarted(true);
  };

  return (
    <section aria-label="Yürüyüşün" className="px-6">
      {/* TODO(therapist): section title and button copy are ours. */}
      <h2 className="font-serif text-3xl text-dusk-900">Yürüyüşün</h2>

      <div className="relative mx-auto mt-4 aspect-[9/16] w-full max-w-[320px] overflow-hidden rounded-3xl bg-dusk-900 shadow-sm">
        {([0, 1] as const).map((slot) => (
          <video
            key={slot}
            ref={videos[slot]}
            src={slots[slot] ?? undefined}
            poster={slot === active && item?.kind === "clip" ? item.poster : undefined}
            preload="auto"
            playsInline
            muted={muted}
            onEnded={() => onEnded(slot)}
            onError={() => onError(slot)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              started && slot === active ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}

        {!started && (reel[0]?.kind === "clip" ? reel[0].poster : reel[0]?.src) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={reel[0].kind === "clip" ? reel[0].poster : reel[0].src} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}

        {item?.kind === "still" && started && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.src} alt={`${getScene(item.sceneId).title} sahnesi`} className="absolute inset-0 h-full w-full object-cover" />
        )}

        {started && item && (
          <p className="absolute bottom-3 left-3 rounded-full bg-dusk-900/60 px-3 py-1 text-xs text-dusk-50 backdrop-blur">
            {getScene(item.sceneId).title}
          </p>
        )}

        {started && !finished && (
          <button
            onClick={() => setMuted((m) => !m)}
            aria-pressed={muted}
            className="absolute right-3 top-3 rounded-full bg-dusk-900/60 px-3 py-1.5 text-xs text-dusk-50 backdrop-blur"
          >
            {muted ? "Sesi aç" : "Sesi kapat"}
          </button>
        )}

        {(!started || finished) && (
          <div className="absolute inset-0 flex items-center justify-center bg-dusk-900/40">
            <button
              onClick={restart}
              className="rounded-full bg-dusk-50 px-6 py-3 text-sm font-medium text-dusk-900 active:scale-[0.98]"
            >
              {finished ? "Baştan izle" : "Yürüyüşünü izle"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
