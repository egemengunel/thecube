"use client";

import { useCallback, useEffect, useState } from "react";
import type { Journey } from "@/content/types";
import { SupportBox } from "./SupportBox";
import { requestAnalysis, splitParagraphs } from "./logic";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; analysis: string; distress: boolean };

export function Analysis({ journey, demo }: { journey: Journey; demo: boolean }) {
  const [state, setState] = useState<State>({ status: "loading" });

  const run = useCallback(async () => {
    setState({ status: "loading" });
    if (demo) {
      await new Promise((r) => setTimeout(r, 900));
      setState({
        status: "done",
        distress: false,
        analysis:
          "Küp, kendini nasıl gördüğünle ilgili. Cam bir küp düşünmüşsün; içi boş ama ışığı geçiriyor.\n\nBu sana ne anlatıyor? Kendine ne kadar açıksın?\n\nBahçenin kapısı açıktı. Kimleri içeri alıyorsun, kimlere kapıyı kapatıyorsun?",
      });
      return;
    }
    try {
      const { analysis, distress } = await requestAnalysis(journey);
      setState({ status: "done", analysis, distress });
    } catch {
      setState({ status: "error" });
    }
  }, [journey, demo]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    run();
  }, [run]);

  if (state.status === "loading") {
    return (
      <p className="mx-6 animate-pulse text-center font-serif text-xl text-dusk-600">
        Terapistin cevaplarını okuyor…
      </p>
    );
  }

  if (state.status === "error") {
    return (
      <div className="mx-6 rounded-3xl border border-dusk-200 bg-white/60 p-6 text-center">
        <p className="text-dusk-800">Yansıma şu an hazırlanamadı. Hikâyen yukarıda duruyor.</p>
        <button
          onClick={run}
          className="mt-4 rounded-full bg-dusk-800 px-6 py-3 text-sm font-medium text-dusk-50"
        >
          Tekrar dene
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {state.distress && <SupportBox />}
      <section aria-label="Yansıma" className="mx-6">
        <h2 className="font-serif text-3xl text-dusk-900">Yansıma</h2>
        <div className="mt-4 space-y-4 font-serif text-[19px] leading-relaxed text-dusk-900">
          {splitParagraphs(state.analysis).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>
    </div>
  );
}
