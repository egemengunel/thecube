"use client";

import { useEffect, useReducer, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { SCENE_ORDER } from "@/content/types";
import { CLOSING_LINES, CRISIS_NOTE, OPENING_LINES, PHRASES, SAFETY_NOTE, getScene } from "@/content/scenes";
import {
  DISTRESS_CLOSING_ID,
  closingClipId,
  narrationClipId,
  openingClipId,
  phraseClipId,
  waitingClipId,
} from "@/content/voice";
import { loadJourney, saveJourney } from "@/lib/journey";
import { flowReducer, type FlowAction, type FlowState } from "./flowReducer";
import { SceneImage } from "./SceneImage";
import { AnswerBox, TextAnswer } from "./AnswerBox";
import { SpokenLines } from "./SpokenLines";
import { voice } from "./voicePlayer";
import "./flow.css";

const OPENING_IDS = OPENING_LINES.map((_, i) => openingClipId(i));
const CLOSING_IDS = CLOSING_LINES.map((_, i) => closingClipId(i));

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
  const [opening, setOpening] = useState(false);
  const [paused, setPaused] = useState(false);
  const canStop = !["intro", "closing", "done"].includes(state.phase);

  useEffect(() => {
    saveJourney(state.journey);
  }, [state.journey]);

  useEffect(() => {
    if (state.phase === "done") router.replace("/result");
  }, [state.phase, router]);

  useGeneration(state, dispatch);

  const sceneId = SCENE_ORDER[Math.min(state.index, SCENE_ORDER.length - 1)];
  const scene = getScene(sceneId);
  const userImage = state.journey.images[sceneId];

  // While generating a correction, keep showing the first image.
  const showUserImage =
    userImage && (state.phase === "reveal" || state.phase === "revising" || state.phase === "closing" || state.revising);
  const imageSrc = showUserImage ? userImage : scene.baseImage;

  // What the guide says on entering each phase.
  useEffect(() => {
    if (state.phase === "generating") {
      void voice.sayAll(state.revising ? [phraseClipId("ok")] : [phraseClipId("ok"), waitingClipId(sceneId)]);
    } else if (state.phase === "reveal" && !state.revised) {
      void voice.say(phraseClipId("revise"));
    } else if (state.phase === "revising" || state.phase === "done") {
      voice.stop();
    }
  }, [state.phase, state.revising, state.revised, sceneId]);

  // Scenes after the first start with the guide's "put the last image aside" line.
  const narrationIds = [
    ...(state.index > 0 ? [phraseClipId("nextScene")] : []),
    ...scene.narration.split("\n").map((_, i) => narrationClipId(sceneId, i)),
  ];

  return (
    <Frame>
      <SceneImage src={imageSrc} alt={scene.title} pulsing={state.phase === "generating"} />

      <SoundToggle />
      {canStop && !paused && (
        <button
          onClick={() => {
            setPaused(true);
            void voice.say(phraseClipId("pause"));
          }}
          className="absolute left-4 top-4 z-20 rounded-full bg-black/30 px-4 py-2 text-xs text-white/85 backdrop-blur-md transition hover:text-white sm:left-8 sm:top-8"
        >
          Bir mola
        </button>
      )}
      <div className="relative z-10 flex h-full flex-col px-6 pb-8 pt-6 sm:px-12 sm:pb-14 lg:px-20 lg:pb-20">
        {state.phase !== "intro" && state.phase !== "closing" && <Progress index={state.index} />}

        <div className="mt-auto flex w-full max-w-xl flex-col gap-5 lg:max-w-2xl">
          {paused && canStop && (
            <div className="flex flex-col gap-5 animate-fade-in">
              <p className="font-serif text-2xl leading-snug text-white sm:text-4xl">{PHRASES.pause}</p>
              <div className="flex flex-wrap gap-3">
                <PrimaryButton
                  onClick={() => {
                    voice.stop();
                    setPaused(false);
                  }}
                >
                  Devam edelim
                </PrimaryButton>
                <SecondaryButton
                  onClick={() => {
                    setPaused(false);
                    dispatch({ type: "STOP" });
                  }}
                >
                  Burada bitirmek istiyorum
                </SecondaryButton>
              </div>
            </div>
          )}

          {!(paused && canStop) && <>
          {state.phase === "intro" &&
            (opening ? (
              <SpokenLines
                clipIds={OPENING_IDS}
                buttonLabel="Başlayalım"
                onDone={() => dispatch({ type: "BEGIN" })}
              />
            ) : (
              <Consent
                onStart={() => {
                  // Inside the tap, so browsers allow audio from here on.
                  voice.unlock(OPENING_IDS[0]);
                  setOpening(true);
                }}
              />
            ))}

          {state.phase === "narration" && (
            <>
              <SceneTitle>{scene.title}</SceneTitle>
              <SpokenLines
                key={sceneId}
                clipIds={narrationIds}
                buttonLabel="Devam"
                onDone={() => dispatch({ type: "NARRATION_DONE" })}
              />
            </>
          )}

          {state.phase === "writing" && (
            <>
              <SceneTitle>{scene.title}</SceneTitle>
              <AnswerBox key={sceneId} scene={scene} onSubmit={(answer) => dispatch({ type: "SUBMIT", answer })} />
            </>
          )}

          {state.phase === "generating" && (
            <p className="font-serif text-xl leading-snug text-white animate-fade-in sm:text-3xl">
              {state.revising ? PHRASES.ok : scene.waiting}
            </p>
          )}

          {state.phase === "failed" && (
            <div className="flex flex-col gap-4 animate-fade-in">
              <p className="font-serif text-lg text-white">Görüntün şu an oluşamadı.</p>
              <PrimaryButton onClick={() => dispatch({ type: "RETRY" })}>Tekrar dene</PrimaryButton>
            </div>
          )}

          {state.phase === "reveal" && (
            <div className="flex flex-col gap-5 animate-fade-in">
              <SceneTitle>{scene.title}</SceneTitle>
              {!state.revised && <p className="font-serif text-xl text-white sm:text-2xl">{PHRASES.revise}</p>}
              <div className="flex flex-wrap gap-3">
                <PrimaryButton onClick={() => dispatch({ type: "NEXT" })}>Devam</PrimaryButton>
                {!state.revised && (
                  <SecondaryButton onClick={() => dispatch({ type: "REVISE" })}>Bir şeyi değiştir</SecondaryButton>
                )}
              </div>
            </div>
          )}

          {state.phase === "revising" && (
            <div className="flex flex-col gap-4 animate-fade-in">
              <SceneTitle>{scene.title}</SceneTitle>
              <p className="font-serif text-xl text-white sm:text-2xl">Değiştirmek istediğin tek şey ne?</p>
              <TextAnswer
                placeholder="Örneğin: ışık biraz daha sarı olsun"
                submitLabel="Değiştir"
                onSubmit={(answer) => dispatch({ type: "SUBMIT", answer })}
                onCancel={() => dispatch({ type: "CANCEL_REVISE" })}
              />
            </div>
          )}

          {state.phase === "closing" && (
            <SpokenLines
              clipIds={state.journey.stopped ? [...CLOSING_IDS.slice(0, 4), DISTRESS_CLOSING_ID] : CLOSING_IDS}
              buttonLabel={state.journey.stopped ? "Devam" : "Sonuçları gör"}
              onDone={() => dispatch({ type: "FINISH" })}
            />
          )}
          </>}
        </div>
      </div>
    </Frame>
  );
}

/** Script 2.1: what the person must know and confirm before starting. */
function Consent({ onStart }: { onStart: () => void }) {
  const [adult, setAdult] = useState(false);
  return (
    <div className="flex flex-col gap-5 animate-fade-in">
      <p className="font-serif text-3xl leading-tight text-white sm:text-5xl">Küp</p>
      <p className="font-serif text-lg leading-relaxed text-white/90 sm:text-2xl">
        Sesli bir rehber eşliğinde dokuz sahnelik bir hayal yolculuğu. {SAFETY_NOTE}
      </p>
      <ul className="flex flex-col gap-1.5 text-sm text-white/75">
        <li>{CRISIS_NOTE}</li>
        <li>Cevapların yalnızca bu cihazda, bu oturum boyunca tutulur. Görsel üretmek için yapay zekâ servisine gönderilir.</li>
        <li>Sesli rehber için sesin açık olsun; kulaklık iyi gelir.</li>
      </ul>
      <label className="flex cursor-pointer items-center gap-3 text-sm text-white">
        <input
          type="checkbox"
          checked={adult}
          onChange={(e) => setAdult(e.target.checked)}
          className="h-5 w-5 accent-white"
        />
        18 yaşından büyüğüm.
      </label>
      <button
        onClick={onStart}
        disabled={!adult}
        className="self-start rounded-full bg-white px-6 py-3 text-sm font-medium text-[#1d1726] transition active:scale-95 disabled:opacity-40"
      >
        Başla
      </button>
    </div>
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
        // A correction edits this scene's own image; otherwise build on the previous scene.
        previousImageUrl: state.revising ? journey.images[sceneId] : previousId ? journey.images[previousId] : undefined,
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

function SecondaryButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="self-start rounded-full border border-white/50 bg-black/20 px-6 py-3 text-sm text-white backdrop-blur-md transition active:scale-95"
    >
      {children}
    </button>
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
