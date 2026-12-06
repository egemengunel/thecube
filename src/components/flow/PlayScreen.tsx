"use client";

import { useEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { MAX_ANSWER_LENGTH, SCENE_ORDER } from "@/content/types";
import { CLOSING_LINES, CRISIS_NOTE, DISTRESS_CLOSING, OPENING_LINES, PHRASES, SAFETY_NOTE, getScene } from "@/content/scenes";
import {
  DISTRESS_CLOSING_ID,
  closingClipId,
  followUpClipId,
  hasClip,
  hintClipId,
  narrationClipId,
  openingClipId,
  phraseClipId,
  waitingClipId,
} from "@/content/voice";
import { loadFlow, loadJourney, saveFlow, saveJourney } from "@/lib/journey";
import { getAnalysis } from "@/components/result/analysisApi";
import {
  HINT_FOLLOW_UP,
  flowReducer,
  qa,
  snapshotOf,
  type FlowAction,
  type FlowSnapshot,
  type FlowState,
  type TurnResult,
} from "./flowReducer";
import { SceneImage } from "./SceneImage";
import { AnswerBox, TextAnswer } from "./AnswerBox";
import { SpokenLines } from "./SpokenLines";
import { voice } from "./voicePlayer";
import "./flow.css";

const OPENING_IDS = OPENING_LINES.map((_, i) => openingClipId(i));
const CLOSING_IDS = CLOSING_LINES.map((_, i) => closingClipId(i));

// State stays null until the browser has loaded (or created) the journey:
// sessionStorage and crypto.randomUUID() can't run during prerender.
// `needsTap`: after a refresh mid-flow the browser blocks audio until the person taps once.
type Screen = { flow: FlowState; needsTap: boolean } | null;
type ScreenAction = FlowAction | { type: "TAPPED" };

function reducer(s: Screen, a: ScreenAction): Screen {
  if (a.type === "LOAD") {
    const flow = flowReducer(null as unknown as FlowState, a);
    return { flow, needsTap: flow.phase !== "intro" && flow.phase !== "done" };
  }
  if (!s) return s;
  if (a.type === "TAPPED") return { ...s, needsTap: false };
  return { ...s, flow: flowReducer(s.flow, a) };
}

const DUZELTME = "\nDüzeltme: ";

export function PlayScreen() {
  const [screen, dispatch] = useReducer(reducer, null);

  useEffect(() => {
    dispatch({ type: "LOAD", journey: loadJourney(), snapshot: loadFlow<FlowSnapshot>() });
  }, []);

  if (!screen) return <Frame />;
  return (
    <Play
      state={screen.flow}
      dispatch={dispatch}
      needsTap={screen.needsTap}
      onTap={() => dispatch({ type: "TAPPED" })}
    />
  );
}

function Play({
  state,
  dispatch,
  needsTap,
  onTap,
}: {
  state: FlowState;
  dispatch: React.Dispatch<FlowAction>;
  needsTap: boolean;
  onTap: () => void;
}) {
  const router = useRouter();
  const [opening, setOpening] = useState(false);
  const [paused, setPaused] = useState(false);
  const canStop = !["intro", "closing", "crisis", "done"].includes(state.phase);
  const silent = needsTap || paused;

  useEffect(() => {
    saveJourney(state.journey);
  }, [state.journey]);

  const { index, phase, revised, revising } = state;
  useEffect(() => {
    saveFlow(snapshotOf({ ...state, index, phase, revised, revising }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, phase, revised, revising, state.journey.sessionId]);

  // The break line is spoken after the paused content has stopped its own voice.
  useEffect(() => {
    if (paused) void voice.say(phraseClipId("pause"));
  }, [paused]);

  useEffect(() => {
    if (state.phase === "done") router.replace("/result");
  }, [state.phase, router]);

  // The image is revealed only after the waiting line has been spoken in full.
  const waitingSpoken = useRef<Promise<unknown>>(Promise.resolve());
  useGeneration(state, dispatch, waitingSpoken);

  // Mild distress (script 2.2): offer a break, once per scene.
  const breakOffered = useRef(-1);
  useTurn(state, dispatch, () => {
    if (breakOffered.current === state.index) return;
    breakOffered.current = state.index;
    setPaused(true);
  });

  useEffect(() => {
    if (state.phase === "crisis") voice.stop();
  }, [state.phase]);

  // The reading takes ~30 s: start it while the closing is spoken (all answers are final now),
  // so /result doesn't wait. getAnalysis caches it and never asks twice; /result retries on failure.
  useEffect(() => {
    if (state.phase === "closing" && !state.journey.stopped) getAnalysis(state.journey).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase, state.journey.stopped]);

  const sceneId = SCENE_ORDER[Math.min(state.index, SCENE_ORDER.length - 1)];
  const scene = getScene(sceneId);
  const userImage = state.journey.images[sceneId];

  // While generating a correction, keep showing the first image.
  const showUserImage =
    userImage && (state.phase === "reveal" || state.phase === "revising" || state.phase === "closing" || state.revising);
  const imageSrc = showUserImage ? userImage : scene.baseImage;

  // What the guide says on entering each phase. Leaving the phase silences it.
  useEffect(() => {
    if (silent) return;
    const ids =
      state.phase === "generating"
        ? state.revising
          ? [phraseClipId("ok")]
          : [phraseClipId("ok"), waitingClipId(sceneId)]
        : state.phase === "reveal" && !state.revised
          ? [phraseClipId("revise")]
          : state.phase === "followup" && state.followUp
            ? [state.followUp.id === HINT_FOLLOW_UP ? hintClipId(sceneId) : followUpClipId(state.followUp.id)].filter(hasClip)
            : [];
    if (ids.length === 0) return;
    const controller = new AbortController();
    const spoken = voice.sayAll(ids, 0, controller.signal);
    if (state.phase === "generating") waitingSpoken.current = spoken;
    return () => controller.abort();
  }, [state.phase, state.revising, state.revised, state.followUp, sceneId, silent]);

  // Room left for a correction inside the answer limit.
  const correctionRoom = MAX_ANSWER_LENGTH - (state.journey.answers[sceneId]?.length ?? 0) - DUZELTME.length;
  const canRevise = !state.revised && correctionRoom > 0;
  // Room left for a follow-up or confirmation answer.
  const sceneText = state.journey.answers[sceneId] ?? "";
  const roomFor = (question: string) => MAX_ANSWER_LENGTH - sceneText.length - qa(question, "").length;

  const narrationIds = scene.narration.split("\n").map((_, i) => narrationClipId(sceneId, i));

  return (
    <Frame>
      <SceneImage src={imageSrc} alt={scene.title} pulsing={state.phase === "generating"} />

      <SoundToggle />
      {canStop && !paused && !needsTap && (
        <button
          onClick={() => setPaused(true)}
          className="absolute left-4 top-4 z-20 rounded-full bg-black/30 px-4 py-2 text-xs text-white/85 backdrop-blur-md transition hover:text-white sm:left-8 sm:top-8"
        >
          Bir mola
        </button>
      )}
      <div className="relative z-10 flex h-full flex-col px-6 pb-8 pt-6 sm:px-12 sm:pb-14 lg:px-20 lg:pb-20">
        {!["intro", "closing", "crisis"].includes(state.phase) && <Progress index={state.index} />}

        <div className="mt-auto flex w-full max-w-xl flex-col gap-5 lg:max-w-2xl">
          {needsTap && (
            <div className="flex flex-col gap-5 animate-fade-in">
              <SceneTitle>{state.phase === "closing" ? "Kapanış" : scene.title}</SceneTitle>
              <p className="font-serif text-2xl leading-snug text-white sm:text-4xl">Kaldığın yerden devam edelim.</p>
              <PrimaryButton
                onClick={() => {
                  // Inside the tap, so browsers allow audio again.
                  voice.unlock(narrationClipId(sceneId, 0));
                  voice.stop();
                  onTap();
                }}
              >
                Devam et
              </PrimaryButton>
            </div>
          )}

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

          {/* Kept mounted (hidden) during a break so typed text survives. */}
          {!needsTap && <div className={paused && canStop ? "hidden" : "contents"}>
          {state.phase === "intro" &&
            (opening ? (
              <SpokenLines
                clipIds={OPENING_IDS}
                buttonLabel="Başlayalım"
                autoContinue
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
                paused={paused}
                autoContinue
                onDone={() => dispatch({ type: "NARRATION_DONE" })}
              />
            </>
          )}

          {state.phase === "writing" && (
            <>
              <SceneTitle>{scene.title}</SceneTitle>
              <AnswerBox
                key={sceneId}
                scene={scene}
                paused={paused}
                onSubmit={(answer) => dispatch({ type: "SUBMIT", answer })}
              />
            </>
          )}

          {state.phase === "checking" && (
            <p aria-label="Rehber dinliyor" className="font-serif text-3xl tracking-[0.4em] text-white/80 animate-pulse">
              …
            </p>
          )}

          {state.phase === "followup" && state.followUp && (
            <div key={state.followUp.id} className="flex flex-col gap-4 animate-fade-in">
              <SceneTitle>{scene.title}</SceneTitle>
              <p className="font-serif text-xl leading-snug text-white sm:text-3xl">{state.followUp.text}</p>
              <TextAnswer
                placeholder="Aklına ilk gelen…"
                maxLength={Math.max(1, roomFor(state.followUp.text))}
                onSubmit={(answer) => dispatch({ type: "SUBMIT", answer })}
              />
              <div className="flex flex-wrap gap-2">
                <Chip onClick={() => dispatch({ type: "SUBMIT", answer: "Bilmiyorum." })}>Bilmiyorum</Chip>
              </div>
            </div>
          )}

          {state.phase === "confirming" && state.confirmation && (
            <Confirmation
              text={state.confirmation}
              sceneTitle={scene.title}
              maxLength={Math.max(1, roomFor(state.confirmation))}
              onConfirm={() => dispatch({ type: "CONFIRM" })}
              onCorrect={(answer) => dispatch({ type: "SUBMIT", answer })}
            />
          )}

          {state.phase === "crisis" && <Crisis onDone={() => dispatch({ type: "FINISH" })} />}

          {state.phase === "generating" && (
            <p className="font-serif text-xl leading-snug text-white animate-fade-in sm:text-3xl">
              {state.revising ? PHRASES.ok : scene.waiting}
            </p>
          )}

          {state.phase === "failed" && (
            <div className="flex flex-col gap-4 animate-fade-in">
              <p className="font-serif text-lg text-white">Görüntün şu an oluşamadı.</p>
              <div className="flex flex-wrap gap-3">
                <PrimaryButton onClick={() => dispatch({ type: "RETRY" })}>Tekrar dene</PrimaryButton>
                {state.revising && (
                  <SecondaryButton onClick={() => dispatch({ type: "KEEP_CURRENT" })}>Şimdiki kalsın</SecondaryButton>
                )}
              </div>
            </div>
          )}

          {state.phase === "reveal" && (
            <div className="flex flex-col gap-5 animate-fade-in">
              <SceneTitle>{scene.title}</SceneTitle>
              {canRevise && <p className="font-serif text-xl text-white sm:text-2xl">{PHRASES.revise}</p>}
              <div className="flex flex-wrap gap-3">
                <PrimaryButton onClick={() => dispatch({ type: "NEXT" })}>Devam</PrimaryButton>
                {canRevise && (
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
                maxLength={Math.max(0, correctionRoom)}
                onSubmit={(answer) => dispatch({ type: "SUBMIT", answer })}
                onCancel={() => dispatch({ type: "CANCEL_REVISE" })}
              />
            </div>
          )}

          {state.phase === "closing" && (
            <SpokenLines
              paused={paused}
              clipIds={state.journey.stopped ? [...CLOSING_IDS.slice(0, 4), DISTRESS_CLOSING_ID] : CLOSING_IDS}
              buttonLabel={state.journey.stopped ? "Devam" : "Sonuçları gör"}
              onDone={() => dispatch({ type: "FINISH" })}
            />
          )}
          </div>}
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

/** Teyit (script 1.2 rule 5): the person's own words back; they confirm or correct. */
function Confirmation({
  text,
  sceneTitle,
  maxLength,
  onConfirm,
  onCorrect,
}: {
  text: string;
  sceneTitle: string;
  maxLength: number;
  onConfirm: () => void;
  onCorrect: (answer: string) => void;
}) {
  const [correcting, setCorrecting] = useState(false);
  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      <SceneTitle>{sceneTitle}</SceneTitle>
      <p className="font-serif text-xl leading-snug text-white sm:text-3xl">{text}</p>
      {correcting ? (
        <TextAnswer
          placeholder="Nasıl olmalı?"
          submitLabel="Devam"
          maxLength={maxLength}
          onSubmit={onCorrect}
          onCancel={() => setCorrecting(false)}
        />
      ) : (
        <div className="flex flex-wrap gap-3">
          <PrimaryButton onClick={onConfirm}>Evet</PrimaryButton>
          <SecondaryButton onClick={() => setCorrecting(true)}>Düzelt</SecondaryButton>
        </div>
      )}
    </div>
  );
}

/** Risk words (script 2.2): stop at once, no reading; 112 and the support note. */
function Crisis({ onDone }: { onDone: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-5 animate-fade-in">
      <p className="font-serif text-2xl leading-snug text-white sm:text-4xl">{CRISIS_NOTE}</p>
      <a
        href="tel:112"
        className="self-start rounded-full bg-white px-6 py-3 text-base font-semibold text-[#1d1726] transition active:scale-95"
      >
        112
      </a>
      <p className="font-serif text-lg leading-relaxed text-white/85 sm:text-2xl">{DISTRESS_CLOSING}</p>
      <SecondaryButton onClick={onDone}>Devam</SecondaryButton>
    </div>
  );
}

/** Calls /api/turn after every answer inside a scene ("checking"). */
function useTurn(state: FlowState, dispatch: React.Dispatch<FlowAction>, onMild: () => void) {
  const { phase, index, turn, journey, asked } = state;
  const mild = useRef(onMild);
  useEffect(() => {
    mild.current = onMild;
  });
  useEffect(() => {
    if (phase !== "checking") return;
    const sceneId = SCENE_ORDER[index];
    const controller = new AbortController();
    // Turns take ~2–4 s; don't keep the person waiting on a stuck request.
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 20000);

    fetch("/api/turn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({ sessionId: journey.sessionId, sceneId, answer: journey.answers[sceneId], followUpsAsked: asked }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as Partial<TurnResult>;
        if (!res.ok || typeof data.distress !== "string") throw new Error(`turn ${res.status}`);
        if (data.distress === "mild") mild.current();
        dispatch({
          type: "TURN_RESULT",
          followUp: data.followUp && typeof data.followUp.text === "string" ? data.followUp : null,
          confirmation: typeof data.confirmation === "string" ? data.confirmation : null,
          short: data.short === true,
          distress: data.distress,
        });
      })
      .catch((err) => {
        // Unmounted or moved on: nothing to do. A timeout still moves on.
        if (controller.signal.aborted && !timedOut) return;
        console.error(err);
        dispatch({ type: "TURN_FAILED" });
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index, turn]);
}

/** Calls /api/scene whenever the flow enters "generating". */
function useGeneration(
  state: FlowState,
  dispatch: React.Dispatch<FlowAction>,
  waitingSpoken: React.RefObject<Promise<unknown>>,
) {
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
        // Same id for the same request (refresh, React dev double-run): Dev C can dedupe and not pay twice.
        requestId: `${journey.sessionId}:${sceneId}:${state.revising ? "fix" : "scene"}:${journey.answers[sceneId]?.length ?? 0}`,
        answer: journey.answers[sceneId],
        // A correction edits this scene's own image; otherwise build on the previous scene.
        previousImageUrl: state.revising ? journey.images[sceneId] : previousId ? journey.images[previousId] : undefined,
      }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { imageUrl?: unknown; distress?: unknown };
        // Script 2.2: risk words stop the flow at once, no image.
        if (res.ok && data.distress === "risk") {
          if (!controller.signal.aborted) dispatch({ type: "DISTRESS_RISK" });
          return;
        }
        if (!res.ok || typeof data.imageUrl !== "string") throw new Error(`scene ${res.status}`);
        const url = data.imageUrl;
        await waitingSpoken.current;
        if (!controller.signal.aborted) dispatch({ type: "IMAGE_READY", url });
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
