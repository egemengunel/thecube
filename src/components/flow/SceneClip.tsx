"use client";

// The scene's clip during the walk (Dev C's /api/clip): asked for as soon as the scene's image
// is ready, it fades in over the image when it arrives, walks from the previous scene into this
// one, and ends on this very image, then fades out. Muted: the guide's voice is the sound here.
// Each clip plays once; /result plays them all back to back.
import { useEffect, useState, useSyncExternalStore } from "react";
import type { SceneId } from "@/content/types";
import { clips } from "@/lib/clips";

// Give up showing it here after this long (it still plays on /result once it arrives).
const GIVE_UP_MS = 90_000;
const FADE_MS = 600;
const played = new Set<string>();

export function SceneClip({ sessionId, sceneId, image }: { sessionId: string; sceneId: SceneId; image: string }) {
  const url = useSyncExternalStore(
    (l) => clips.subscribe(l),
    () => clips.clipFor(sessionId, sceneId, image),
    () => undefined,
  );
  const [stage, setStage] = useState<"loading" | "playing" | "fading" | "done">("loading");
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setGaveUp(true), GIVE_UP_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (stage !== "fading") return;
    const t = setTimeout(() => setStage("done"), FADE_MS);
    return () => clearTimeout(t);
  }, [stage]);

  if (!url || stage === "done" || (gaveUp && stage === "loading")) return null;
  if (stage === "loading" && played.has(url)) return null;

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 ${
        stage === "playing" ? "opacity-100" : "opacity-0"
      }`}
    >
      <video
        src={url}
        muted
        playsInline
        autoPlay
        preload="auto"
        onPlaying={() => {
          played.add(url);
          setStage("playing");
        }}
        onEnded={() => setStage("fading")}
        onError={() => setStage("done")}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/70 sm:bg-gradient-to-tr sm:from-black/75 sm:via-black/20 sm:to-transparent" />
    </div>
  );
}
