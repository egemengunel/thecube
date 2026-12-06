"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Journey } from "@/content/types";
import { loadJourney } from "@/lib/journey";
import { DEMO_JOURNEY } from "@/components/result/scenes-meta";
import { hasStory } from "@/components/result/logic";
import { StoryRecap } from "@/components/result/StoryRecap";
import { Analysis } from "@/components/result/Analysis";
import { ClosingNotes } from "@/components/result/ClosingNotes";
import { SupportBox } from "@/components/result/SupportBox";

function ResultInner() {
  const demo = useSearchParams().get("demo") === "1";
  const [journey, setJourney] = useState<Journey | null | undefined>(undefined);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setJourney(demo ? DEMO_JOURNEY : loadJourney());
  }, [demo]);

  if (journey === undefined) return null;

  if (!journey || !hasStory(journey)) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 text-center">
        <h1 className="font-serif text-3xl text-dusk-900">Henüz bir hikâyen yok</h1>
        <p className="mt-3 text-dusk-700">Çölde yürümeye başlayınca burada görünecek.</p>
        <Link
          href="/play"
          className="mt-8 rounded-full bg-dusk-800 px-8 py-4 font-medium text-dusk-50"
        >
          Oyuna başla
        </Link>
      </main>
    );
  }

  // Script 2.2: if the person stopped early, keep the page short and soft: no analysis,
  // support information first.
  if (journey.stopped) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-10 py-10">
        <SupportBox />
        <ClosingNotes />
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-10 py-10">
      <StoryRecap journey={journey} />
      <Analysis journey={journey} demo={demo} />
      <ClosingNotes />
    </main>
  );
}

export default function ResultPage() {
  return (
    <Suspense>
      <ResultInner />
    </Suspense>
  );
}
