"use client";

import { useState } from "react";
import { shareLanding } from "./share";

// Verbatim from docs/content/kup-testi-oturum-gecmisi.md, "Kapanış".
const CLOSING_NOTE =
  "Hayalinin ne anlattığını en iyi sen bilirsin. Bu yorumlar sadece bir kapı aralıyor. Bir imge içinde kıpırtı yarattıysa, onu bir uzmanla konuşmak da iyi gelebilir.";

export function ClosingNotes({ showShare = true }: { showShare?: boolean }) {
  const [msg, setMsg] = useState("");

  async function share() {
    const outcome = await shareLanding({ url: window.location.origin, nav: navigator });
    // TODO(therapist): UI micro-copy below is ours, not from the content file.
    if (outcome === "copied") setMsg("Link kopyalandı.");
    if (outcome === "failed") setMsg("Paylaşım şu an açılamadı.");
  }

  return (
    <footer className="mx-6 mt-4 flex flex-col items-center gap-6 text-center">
      {showShare && (
        <>
          <button
            onClick={share}
            className="w-full rounded-full bg-dusk-800 px-8 py-4 text-base font-medium text-dusk-50 transition hover:bg-dusk-900 active:scale-[0.98]"
          >
            Bir arkadaşına oynat
          </button>
          {msg && <p className="-mt-3 text-sm text-dusk-600">{msg}</p>}
        </>
      )}

      <div className="text-sm leading-relaxed text-dusk-800">
        <p className="font-semibold">Bu bilimsel bir test değil, bir hayal oyunu.</p>
        <p className="mt-2">{CLOSING_NOTE}</p>
      </div>
    </footer>
  );
}
