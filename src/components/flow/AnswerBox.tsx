"use client";

import { useEffect, useState } from "react";
import { MAX_ANSWER_LENGTH, type Scene } from "@/content/types";
import { PHRASES } from "@/content/scenes";
import { hintClipId, phraseClipId, questionClipId } from "@/content/voice";
import { voice } from "./voicePlayer";

// Script 1.2: at least 3–4 s of silence after each question; a little more for a calmer rhythm.
const QUESTION_GAP_MS = 4500;

/** The scene's questions, read aloud one by one, with a free-text answer. */
export function AnswerBox({ scene, onSubmit }: { scene: Scene; onSubmit: (answer: string) => void }) {
  const [speaking, setSpeaking] = useState<number | null>(0);
  const [helper, setHelper] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (let i = 0; i < scene.questions.length && !cancelled; i++) {
        setSpeaking(i);
        await voice.say(questionClipId(scene.id, i));
        if (!cancelled && i < scene.questions.length - 1) {
          await new Promise((r) => setTimeout(r, QUESTION_GAP_MS));
        }
      }
      if (!cancelled) setSpeaking(null);
    })();
    return () => {
      cancelled = true;
      voice.stop();
    };
  }, [scene]);

  const help = (text: string, clipId: string) => {
    setSpeaking(null);
    setHelper(text);
    void voice.say(clipId);
  };

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      <ul className="flex flex-col gap-1.5 font-serif text-lg leading-snug text-white/90 sm:text-2xl">
        {scene.questions.map((q, i) => (
          <li
            key={q}
            className={`transition-opacity duration-500 ${speaking === null || speaking === i ? "opacity-100" : "opacity-50"}`}
          >
            {q}
          </li>
        ))}
      </ul>

      {helper && (
        <p className="font-serif text-base italic text-white/80 animate-fade-in sm:text-lg">{helper}</p>
      )}

      <TextAnswer placeholder="Ne görüyorsun, ne hissediyorsun?" onSubmit={onSubmit} />

      <div className="flex flex-wrap gap-2">
        <Chip onClick={() => help(scene.hint, hintClipId(scene.id))}>Biraz yardım</Chip>
        <Chip onClick={() => help(PHRASES.dontKnow, phraseClipId("dontKnow"))}>Bilmiyorum</Chip>
        <Chip onClick={() => help(PHRASES.cantSee, phraseClipId("cantSee"))}>Göremiyorum</Chip>
        {scene.id === "storm" && (
          // Script, scene 8: if it gets too intense, the guide offers to let the storm ease.
          <Chip onClick={() => help(PHRASES.stormSoften, phraseClipId("stormSoften"))}>Çok yoğun geldi</Chip>
        )}
      </div>
    </div>
  );
}

/** Textarea + counter + submit; also used for the one-time correction. */
export function TextAnswer({
  placeholder,
  submitLabel = "Devam",
  onSubmit,
  onCancel,
}: {
  placeholder: string;
  submitLabel?: string;
  onSubmit: (answer: string) => void;
  onCancel?: () => void;
}) {
  const [text, setText] = useState("");
  const length = text.trim().length;
  const valid = length > 0 && length <= MAX_ANSWER_LENGTH;

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit(text.trim());
      }}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={MAX_ANSWER_LENGTH + 200}
        rows={4}
        autoFocus
        placeholder={placeholder}
        className="w-full resize-none rounded-2xl border border-white/20 bg-black/40 p-4 text-base text-white placeholder:text-white/50 backdrop-blur-md focus:border-white/60 focus:outline-none sm:text-lg"
      />
      <div className="flex items-center justify-between gap-3">
        <span className={`text-xs ${length > MAX_ANSWER_LENGTH ? "text-red-300" : "text-white/60"}`}>
          {length}/{MAX_ANSWER_LENGTH}
        </span>
        <div className="flex gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full border border-white/40 px-5 py-3 text-sm text-white transition active:scale-95"
            >
              Vazgeç
            </button>
          )}
          <button
            type="submit"
            disabled={!valid}
            className="rounded-full bg-white px-6 py-3 text-sm font-medium text-[#1d1726] transition disabled:opacity-40"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

function Chip({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-white/30 bg-black/20 px-3.5 py-1.5 text-xs text-white/85 backdrop-blur-md transition hover:border-white/60 active:scale-95"
    >
      {children}
    </button>
  );
}
