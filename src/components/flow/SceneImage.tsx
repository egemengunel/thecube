"use client";

import { useState } from "react";

const PLACEHOLDER = "/placeholder-scene.svg";

type Props = {
  src: string;
  alt: string;
  pulsing?: boolean;
};

/** Full-bleed 9:16 scene image. Crossfades when `src` changes; falls back to a placeholder. */
export function SceneImage({ src, alt, pulsing = false }: Props) {
  const [layers, setLayers] = useState<{ current: string; previous: string | null }>({
    current: src,
    previous: null,
  });
  const [failed, setFailed] = useState<Set<string>>(new Set());

  // New src: keep the old one underneath so the new one fades in over it.
  if (layers.current !== src) setLayers({ current: src, previous: layers.current });

  const resolve = (u: string) => (failed.has(u) ? PLACEHOLDER : u);
  const markFailed = (u: string) =>
    setFailed((f) => (f.has(u) ? f : new Set(f).add(u)));

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#1d1726]">
      {layers.previous && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`prev-${layers.previous}`}
          src={resolve(layers.previous)}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => markFailed(layers.previous!)}
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={`cur-${layers.current}`}
        src={resolve(layers.current)}
        alt={alt}
        className={`absolute inset-0 h-full w-full object-cover animate-fade-in ${pulsing ? "animate-breathe" : ""}`}
        onError={() => markFailed(layers.current)}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/70 sm:bg-gradient-to-tr sm:from-black/75 sm:via-black/20 sm:to-transparent" />
    </div>
  );
}
