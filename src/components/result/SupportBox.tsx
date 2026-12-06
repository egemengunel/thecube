import { CRISIS_NOTE, DISTRESS_CLOSING } from "@/content/scenes";

// CRISIS_NOTE is written for before the game ("…şu an sana uygun değil"); after it we keep only its
// emergency sentence ("Acil durumda 112'yi ara.").
const EMERGENCY_LINE = CRISIS_NOTE.slice(CRISIS_NOTE.indexOf("Acil durumda"));

/** Therapist-written copy from the content file (sections 2.1 and 7). */
export function SupportBox() {
  return (
    <aside role="note" className="mx-6 rounded-3xl border border-dusk-300 bg-dusk-100 p-6 text-dusk-900">
      <p className="font-serif text-xl leading-snug">{DISTRESS_CLOSING}</p>
      <a href="tel:112" className="mt-4 inline-block text-[15px] font-semibold underline">
        {EMERGENCY_LINE}
      </a>
    </aside>
  );
}
