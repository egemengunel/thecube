"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_ANSWER_LENGTH, type Scene } from "@/content/types";
import { PHRASES } from "@/content/scenes";
import { hintClipId, phraseClipId, questionClipId } from "@/content/voice";
import { voice } from "./voicePlayer";
import { MicButton } from "./MicButton";

// A short breath between questions; the flow should keep moving (team feedback).
const QUESTION_GAP_MS = 1500;

/**
 * The scene's questions, read aloud one by one, with a free-text answer.
 * Stays mounted during a break (`paused`) so typed text isn't lost.
 */
export function AnswerBox({
  scene,
  onSubmit,
  paused = false,
  sessionId,
}: {
  sessionId?: string;
  scene: Scene;
  onSubmit: (answer: string) => void;
  paused?: boolean;
}) {
  const [speaking, setSpeaking] = useState<number | null>(0);
  const [helper, setHelper] = useState<string | null>(null);
  const questionsRead = useRef(false);
  const loop = useRef<AbortController | null>(null);

  // Read the questions once (not again after a break or a help line).
  useEffect(() => {
    if (paused || questionsRead.current) return;
    const controller = new AbortController();
    loop.current = controller;
    (async () => {
      for (let i = 0; i < scene.questions.length; i++) {
        setSpeaking(i);
        if (!(await voice.sayAll([questionClipId(scene.id, i)], 0, controller.signal))) return;
        if (i < scene.questions.length - 1) {
          await new Promise((r) => setTimeout(r, QUESTION_GAP_MS));
          if (controller.signal.aborted) return;
        }
      }
      questionsRead.current = true;
      setSpeaking(null);
    })();
    return () => controller.abort();
  }, [scene, paused]);

  const help = (text: string, clipId: string) => {
    // Stop reading the questions so the help line isn't cut off by the next one.
    questionsRead.current = true;
    loop.current?.abort();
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

      <TextAnswer placeholder="Ne görüyorsun, ne hissediyorsun?" onSubmit={onSubmit} sessionId={sessionId} />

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
  maxLength = MAX_ANSWER_LENGTH,
  sessionId,
}: {
  /** With a session, a mic button lets the person speak the answer. */
  sessionId?: string;
  placeholder: string;
  submitLabel?: string;
  onSubmit: (answer: string) => void;
  onCancel?: () => void;
  maxLength?: number;
}) {
  const [text, setText] = useState("");
  const length = text.trim().length;
  const valid = length > 0 && length <= maxLength;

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
        maxLength={maxLength + 200}
        rows={4}
        autoFocus
        placeholder={placeholder}
        className="w-full resize-none rounded-2xl border border-white/20 bg-black/40 p-4 text-base text-white placeholder:text-white/50 backdrop-blur-md focus:border-white/60 focus:outline-none sm:text-lg"
      />
      {sessionId && (
        <MicButton sessionId={sessionId} onText={(t) => setText((cur) => (cur.trim() ? `${cur.trim()} ${t}` : t))} />
      )}
      <div className="flex items-center justify-between gap-3">
        <span className={`text-xs ${length > maxLength ? "text-red-300" : "text-white/60"}`}>
          {length}/{maxLength}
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
