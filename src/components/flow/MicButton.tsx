"use client";

// Speak instead of type (Dev C's /api/transcribe). The text goes into the answer box, editable:
// speech recognition sometimes splits words wrongly, so the person sees and fixes it first.
import { useEffect, useRef, useState } from "react";
import { voice } from "./voicePlayer";

type State = "idle" | "recording" | "transcribing" | "unheard";

export function MicButton({ sessionId, onText }: { sessionId: string; onText: (text: string) => void }) {
  const [state, setState] = useState<State>("idle");
  const recorder = useRef<MediaRecorder | null>(null);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia);
    return () => recorder.current?.stream.getTracks().forEach((t) => t.stop());
  }, []);

  if (!supported) return null;

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voice.stop(); // the guide stops talking while the person speaks
      const rec = new MediaRecorder(stream);
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setState("transcribing");
        const form = new FormData();
        form.append("sessionId", sessionId);
        form.append("audio", new Blob(parts, { type: rec.mimeType }), "answer");
        const text = await fetch("/api/transcribe", { method: "POST", body: form })
          .then(async (res) => (res.ok ? ((await res.json()) as { text?: string }).text ?? "" : ""))
          .catch(() => "");
        if (text.trim()) {
          onText(text.trim());
          setState("idle");
        } else setState("unheard");
      };
      recorder.current = rec;
      rec.start();
      setState("recording");
    } catch {
      setState("unheard"); // no permission or no microphone: typing still works
    }
  }

  const recording = state === "recording";
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={state === "transcribing"}
        onClick={() => (recording ? recorder.current?.stop() : start())}
        aria-label={recording ? "Kaydı bitir" : "Sesli cevap ver"}
        className={`flex items-center gap-2 self-start rounded-full border px-4 py-2 text-sm text-white backdrop-blur-md transition active:scale-95 disabled:opacity-50 ${
          recording ? "animate-pulse border-red-300 bg-red-500/40" : "border-white/40 bg-black/20"
        }`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="9" y="2" width="6" height="12" rx="3" />
          <path d="M5 10a7 7 0 0 0 14 0M12 17v5" />
        </svg>
        {recording ? "Bitir" : state === "transcribing" ? "Yazıya çevriliyor…" : "Konuş"}
      </button>
      {/* TODO(therapist/team): this copy is ours (wording suggested in Dev C's spec). */}
      <span className="text-[11px] text-white/55">
        {state === "unheard"
          ? "Sesini duyamadım; istersen yazabilirsin."
          : "Sesin yalnızca yazıya çevrilmek için kullanılır, saklanmaz."}
      </span>
    </div>
  );
}
