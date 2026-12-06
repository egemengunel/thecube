"use client";

import { useEffect, useState } from "react";
import { MAX_ANSWER_LENGTH, type SceneId } from "@/content/types";
import { questionClipId } from "@/content/voice";
import { voice } from "./voicePlayer";

type Props = {
  sceneId: SceneId;
  questions: string[];
  onSubmit: (answer: string) => void;
};

export function AnswerBox({ sceneId, questions, onSubmit }: Props) {
  const [text, setText] = useState("");
  const [speaking, setSpeaking] = useState<number | null>(0);

  // Read the questions aloud one after another, highlighting the one being read.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (let i = 0; i < questions.length && !cancelled; i++) {
        setSpeaking(i);
        await voice.say(questionClipId(sceneId, i), questions[i]);
      }
      if (!cancelled) setSpeaking(null);
    })();
    return () => {
      cancelled = true;
      voice.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId]);
  const length = text.trim().length;
  const valid = length > 0 && length <= MAX_ANSWER_LENGTH;

  return (
    <form
      className="flex flex-col gap-4 animate-fade-in"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit(text.trim());
      }}
    >
      <ul className="flex flex-col gap-1.5 font-serif text-lg leading-snug text-white/90 sm:text-2xl">
        {questions.map((q, i) => (
          <li
            key={q}
            className={`transition-opacity duration-500 ${speaking === null || speaking === i ? "opacity-100" : "opacity-50"}`}
          >
            {q}
          </li>
        ))}
      </ul>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_ANSWER_LENGTH + 200}
        rows={4}
        autoFocus
        placeholder="Ne görüyorsun, ne hissediyorsun?"
        className="w-full resize-none rounded-2xl border border-white/20 bg-black/40 p-4 text-base text-white placeholder:text-white/50 backdrop-blur-md focus:border-white/60 focus:outline-none"
      />
      <div className="flex items-center justify-between">
        <span
          className={`text-xs ${length > MAX_ANSWER_LENGTH ? "text-red-300" : "text-white/60"}`}
        >
          {length}/{MAX_ANSWER_LENGTH}
        </span>
        <button
          type="submit"
          disabled={!valid}
          className="rounded-full bg-white px-6 py-3 text-sm font-medium text-[#1d1726] transition disabled:opacity-40"
        >
          Devam
        </button>
      </div>
    </form>
  );
}
