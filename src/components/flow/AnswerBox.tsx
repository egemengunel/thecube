"use client";

import { useState } from "react";
import { MAX_ANSWER_LENGTH } from "@/content/types";

type Props = {
  questions: string[];
  onSubmit: (answer: string) => void;
};

export function AnswerBox({ questions, onSubmit }: Props) {
  const [text, setText] = useState("");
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
        {questions.map((q) => (
          <li key={q}>{q}</li>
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
