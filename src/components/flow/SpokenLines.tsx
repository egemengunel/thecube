"use client";

import { useEffect, useState } from "react";
import { getClip } from "@/content/voice";
import { voice } from "./voicePlayer";

// A breath between spoken lines, for a slower, meditative rhythm.
const LINE_GAP_MS = 1200;
// After the last line, a short breath before moving on by itself.
const AUTO_CONTINUE_MS = 1500;

/**
 * Shows and speaks clips line by line; tap to skip to the end, then a button continues.
 * Every line is laid out from the start (invisible until spoken), so the text never jumps.
 * While `paused`, nothing is spoken; on resume the lines start again from the top.
 */
export function SpokenLines({
  clipIds,
  buttonLabel,
  onDone,
  paused = false,
  autoContinue = false,
}: {
  clipIds: string[];
  buttonLabel: string;
  onDone: () => void;
  paused?: boolean;
  /** Move on by itself after the last line (the button stays as a fallback). */
  autoContinue?: boolean;
}) {
  const [shown, setShown] = useState(1);
  const [finished, setFinished] = useState(false);
  const key = clipIds.join("|");

  useEffect(() => {
    if (paused) return;
    const controller = new AbortController();
    (async () => {
      setFinished(false);
      for (let i = 0; i < clipIds.length; i++) {
        setShown(i + 1);
        if (!(await voice.sayAll([clipIds[i]], 0, controller.signal))) return;
        if (i < clipIds.length - 1) {
          await new Promise((r) => setTimeout(r, LINE_GAP_MS));
          if (controller.signal.aborted) return;
        }
      }
      setFinished(true);
      if (autoContinue) {
        await new Promise((r) => setTimeout(r, AUTO_CONTINUE_MS));
        if (!controller.signal.aborted) onDone();
      }
    })();
    return () => controller.abort();
    // Restart only when the lines change or after a pause.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, paused]);

  const skip = () => {
    voice.stop();
    setShown(clipIds.length);
    setFinished(true);
    if (autoContinue) onDone();
  };

  return (
    <div className="flex flex-col gap-6" onClick={finished ? undefined : skip}>
      <div className="flex flex-col gap-2">
        {clipIds.map((id, i) => (
          <p
            key={id}
            aria-hidden={i >= shown}
            className={`font-serif text-2xl leading-snug text-white transition-opacity duration-1000 sm:text-4xl ${
              i >= shown ? "opacity-0" : i < shown - 1 ? "opacity-70" : "opacity-100"
            }`}
          >
            {getClip(id).text}
          </p>
        ))}
      </div>
      <div className="h-12">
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
          <p className="pt-3 text-xs text-white/50">Geçmek için dokun</p>
        )}
      </div>
    </div>
  );
}
