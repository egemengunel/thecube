"use client";

import { useEffect, useState } from "react";
import { getClip } from "@/content/voice";
import { voice } from "./voicePlayer";

// A breath between spoken lines, for a slower, meditative rhythm.
const LINE_GAP_MS = 1200;

/** Shows and speaks clips line by line; tap to skip to the end, then a button continues. */
export function SpokenLines({
  clipIds,
  buttonLabel,
  onDone,
}: {
  clipIds: string[];
  buttonLabel: string;
  onDone: () => void;
}) {
  const [shown, setShown] = useState(1);
  const [finished, setFinished] = useState(false);
  const key = clipIds.join("|");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (let i = 0; i < clipIds.length && !cancelled; i++) {
        setShown(i + 1);
        await voice.say(clipIds[i]);
        if (!cancelled && i < clipIds.length - 1) await new Promise((r) => setTimeout(r, LINE_GAP_MS));
      }
      if (!cancelled) setFinished(true);
    })();
    return () => {
      cancelled = true;
      voice.stop();
    };
    // Restart only when the lines change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const skip = () => {
    voice.stop();
    setShown(clipIds.length);
    setFinished(true);
  };

  return (
    <div className="flex flex-col gap-6" onClick={finished ? undefined : skip}>
      <div className="flex flex-col gap-2">
        {clipIds.slice(0, shown).map((id, i) => (
          <p
            key={id}
            className={`font-serif text-2xl leading-snug text-white animate-fade-in sm:text-4xl ${i < shown - 1 ? "opacity-70" : ""}`}
          >
            {getClip(id).text}
          </p>
        ))}
      </div>
      {finished ? (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDone();
          }}
          className="self-start rounded-full bg-white px-6 py-3 text-sm font-medium text-[#1d1726] animate-fade-in active:scale-95"
        >
          {buttonLabel}
        </button>
      ) : (
        <p className="text-xs text-white/50">Geçmek için dokun</p>
      )}
    </div>
  );
}
