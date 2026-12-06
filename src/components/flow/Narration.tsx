"use client";

import { useEffect, useState } from "react";

const LINE_MS = 1800;

/** Shows narration line by line; tap to show everything at once. */
export function Narration({ text, onDone }: { text: string; onDone: () => void }) {
  const lines = text.split("\n");
  const [shown, setShown] = useState(1);
  const all = shown >= lines.length;

  useEffect(() => {
    if (all) return;
    const t = setTimeout(() => setShown((n) => n + 1), LINE_MS);
    return () => clearTimeout(t);
  }, [shown, all]);

  return (
    <div className="flex flex-col gap-6" onClick={() => setShown(lines.length)}>
      <div className="flex flex-col gap-2">
        {lines.slice(0, shown).map((line, i) => (
          <p key={i} className="font-serif text-2xl leading-snug text-white animate-fade-in sm:text-4xl">
            {line}
          </p>
        ))}
      </div>
      {all && (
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
