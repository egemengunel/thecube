"use client";

import { useRouter } from "next/navigation";
import { clearJourney } from "@/lib/journey";

/** Clears this device's journey and starts a fresh play. */
// TODO(therapist/team): the label is ours.
export function StartOver() {
  const router = useRouter();
  return (
    <button
      onClick={() => {
        clearJourney();
        router.push("/play");
      }}
      className="mx-6 rounded-full border border-dusk-400 px-8 py-4 text-base font-medium text-dusk-800 transition hover:bg-dusk-100 active:scale-[0.98]"
    >
      Baştan başla
    </button>
  );
}
