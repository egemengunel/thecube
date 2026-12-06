"use client";

import { useEffect, useReducer, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { SCENE_ORDER } from "@/content/types";
import { CLOSING_LINE, getScene } from "@/content/scenes";
import { loadJourney, saveJourney } from "@/lib/journey";
import { flowReducer, type FlowAction, type FlowState } from "./flowReducer";
import { SceneImage } from "./SceneImage";
import { AnswerBox } from "./AnswerBox";
import { Narration } from "./Narration";
import { voice } from "./voicePlayer";
import { CLOSING_ID, WELCOME_ID, WELCOME_TEXT } from "@/content/voice";
import "./flow.css";

// State stays null until the browser has loaded (or created) the journey:
// sessionStorage and crypto.randomUUID() can't run during prerender.
const reducer = (s: FlowState | null, a: FlowAction) =>
  a.type === "LOAD" || s ? flowReducer(s as FlowState, a) : s;

export function PlayScreen() {
  const [state, dispatch] = useReducer(reducer, null);

  useEffect(() => {
    dispatch({ type: "LOAD", journey: loadJourney() });
  }, []);

  if (!state) return <Frame />;
  return <Play state={state} dispatch={dispatch} />;
}

function Play({ state, dispatch }: { state: FlowState; dispatch: React.Dispatch<FlowAction> }) {
  const router = useRouter();

  useEffect(() => {
    saveJourney(state.journey);
  }, [state.journey]);

  useEffect(() => {
    if (state.phase === "done") router.replace("/result");
  }, [state.phase, router]);

  useGeneration(state, dispatch);
  const [welcoming, setWelcoming] = useState(false);

  const sceneId = SCENE_ORDER[Math.min(state.index, SCENE_ORDER.length - 1)];
  const scene = getScene(sceneId);
  const userImage = state.journey.images[sceneId];
  const isLast = state.index === SCENE_ORDER.length - 1;

  const imageSrc =
    state.phase === "reveal" && userImage ? userImage : scene.baseImage;

  useEffect(() => {
    if (state.phase === "reveal" && isLast) void voice.say(CLOSING_ID, CLOSING_LINE);
    if (state.phase === "generating" || state.phase === "done") voice.stop();
  }, [state.phase, isLast]);

  const begin = () => {
    setWelcoming(true);
    // Called inside the tap, so the browser allows audio from here on.
    voice.say(WELCOME_ID, WELCOME_TEXT).then(() => dispatch({ type: "BEGIN" }));
  };

  return (
    <Frame>
      <SceneImage src={imageSrc} alt={scene.title} pulsing={state.phase === "generating"} />

      <SoundToggle />
      <div className="relative z-10 flex h-full flex-col px-6 pb-8 pt-6 sm:px-12 sm:pb-14 lg:px-20 lg:pb-20">
        {state.phase !== "intro" && <Progress index={state.index} />}

        <div className="mt-auto flex w-full max-w-xl flex-col gap-5 lg:max-w-2xl">
          {state.phase === "intro" && welcoming && (
            <div className="flex flex-col gap-6" onClick={() => voice.stop()}>
              <p className="font-serif text-2xl leading-snug text-white animate-fade-in sm:text-4xl">
                {WELCOME_TEXT}
              </p>
              <p className="text-xs text-white/60">Geçmek için dokun</p>
            </div>
          )}

          {state.phase === "intro" && !welcoming && (
            <div className="flex flex-col gap-6 animate-fade-in">
              <p className="font-serif text-3xl leading-tight text-white sm:text-5xl">Küp</p>
              <p className="font-serif text-lg leading-relaxed text-white/90 sm:text-2xl">
                Bu küçük bir kendini keşfetme araştırması.
                <br />
                Düşünme. Aklına ilk gelen görüntüyü yaz.
              </p>
              <PrimaryButton onClick={begin}>Başla</PrimaryButton>
            </div>
          )}

          {state.phase === "narration" && (
            <>
              <SceneTitle>{scene.title}</SceneTitle>
              <Narration
                key={sceneId}
                sceneId={sceneId}
                text={scene.narration}
                onDone={() => dispatch({ type: "NARRATION_DONE" })}
              />
            </>
          )}

          {state.phase === "writing" && (
            <>
              <SceneTitle>{scene.title}</SceneTitle>
              <AnswerBox
                key={sceneId}
                sceneId={sceneId}
                questions={scene.questions}
                onSubmit={(answer) => dispatch({ type: "SUBMIT", answer })}
              />
            </>
          )}

          {state.phase === "generating" && (
            <p className="text-center font-serif text-xl text-white animate-fade-in">
              Dünyan şekilleniyor…
            </p>
          )}

          {state.phase === "failed" && (
            <div className="flex flex-col items-center gap-4 text-center animate-fade-in">
              <p className="font-serif text-lg text-white">
                Görüntün şu an oluşamadı.
              </p>
              <PrimaryButton onClick={() => dispatch({ type: "RETRY" })}>Tekrar dene</PrimaryButton>
            </div>
          )}

          {state.phase === "reveal" && (
            <div className="flex flex-col gap-5 animate-fade-in">
              <SceneTitle>{scene.title}</SceneTitle>
              {isLast && (
                <p className="font-serif text-xl text-white">{CLOSING_LINE}</p>
              )}
              <PrimaryButton onClick={() => dispatch({ type: "NEXT" })}>
                {isLast ? "Bitir" : "Devam"}
              </PrimaryButton>
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/** Calls /api/scene whenever the flow enters "generating". */
function useGeneration(state: FlowState, dispatch: React.Dispatch<FlowAction>) {
  const { phase, index, attempt, journey } = state;
  useEffect(() => {
    if (phase !== "generating") return;
    const sceneId = SCENE_ORDER[index];
    const previousId = index > 0 ? SCENE_ORDER[index - 1] : undefined;
    const controller = new AbortController();

    fetch("/api/scene", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        sessionId: journey.sessionId,
        sceneId,
        answer: journey.answers[sceneId],
        previousImageUrl: previousId ? journey.images[previousId] : undefined,
      }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { imageUrl?: unknown };
        if (!res.ok || typeof data.imageUrl !== "string") throw new Error(`scene ${res.status}`);
        dispatch({ type: "IMAGE_READY", url: data.imageUrl });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error(err);
        dispatch({ type: "IMAGE_FAILED" });
      });

    return () => controller.abort();
    // Re-run only for a new scene or a new attempt, not on every journey change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index, attempt]);
}

function Frame({ children }: { children?: React.ReactNode }) {
  return (
    <main className="relative h-dvh w-full overflow-hidden bg-black">{children}</main>
  );
}

function SoundToggle() {
  const muted = useSyncExternalStore(
    (l) => voice.subscribe(l),
    () => voice.muted,
    () => false,
  );
  return (
    <button
      onClick={() => voice.setMuted(!muted)}
      aria-label={muted ? "Sesi aç" : "Sesi kapat"}
      className="absolute right-4 top-4 z-20 rounded-full bg-black/30 p-2.5 text-white/80 backdrop-blur-md transition hover:text-white sm:right-8 sm:top-8"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M11 5 6 9H2v6h4l5 4V5z" />
        {muted ? (
          <path d="m23 9-6 6M17 9l6 6" />
        ) : (
          <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
        )}
      </svg>
    </button>
  );
}

function Progress({ index }: { index: number }) {
  return (
    <div className="flex justify-center gap-2" aria-label={`Sahne ${index + 1} / ${SCENE_ORDER.length}`}>
      {SCENE_ORDER.map((id, i) => (
        <span
          key={id}
          className={`h-1.5 w-1.5 rounded-full transition ${i < index ? "bg-white" : i === index ? "bg-white scale-150" : "bg-white/30"}`}
        />
      ))}
    </div>
  );
}

function SceneTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs uppercase tracking-[0.3em] text-white/70">{children}</p>
  );
}

function PrimaryButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="self-start rounded-full bg-white px-6 py-3 text-sm font-medium text-[#1d1726] transition active:scale-95"
    >
      {children}
    </button>
  );
}
