"use client";

import { useEffect, useState } from "react";
import type { SceneId } from "@/content/types";
import { narrationClipId } from "@/content/voice";
import { voice } from "./voicePlayer";

/** Shows and speaks the narration line by line; tap to skip to the end. */
export function Narration({
  sceneId,
  text,
  onDone,
}: {
  sceneId: SceneId;
  text: string;
  onDone: () => void;
}) {
  const lines = text.split("\n");
  const [shown, setShown] = useState(1);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (let i = 0; i < lines.length && !cancelled; i++) {
        setShown(i + 1);
        await voice.say(narrationClipId(sceneId, i), lines[i]);
      }
      if (!cancelled) setFinished(true);
    })();
    return () => {
      cancelled = true;
      voice.stop();
    };
    // Restart only for a new scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId, text]);

  const skip = () => {
    voice.stop();
    setShown(lines.length);
    setFinished(true);
  };

  return (
    <div className="flex flex-col gap-6" onClick={finished ? undefined : skip}>
      <div className="flex flex-col gap-2">
        {lines.slice(0, shown).map((line, i) => (
          <p key={i} className="font-serif text-2xl leading-snug text-white animate-fade-in sm:text-4xl">
            {line}
          </p>
        ))}
      </div>
      {finished && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDone();
          }}
          className="self-start rounded-full bg-white px-6 py-3 text-sm font-medium text-[#1d1726] animate-fade-in active:scale-95"
        >
          Devam
        </button>
      )}
    </div>
  );
}
