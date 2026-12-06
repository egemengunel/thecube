"use client";

import { SCENE_ORDER, type Journey } from "@/content/types";
import { getScene } from "@/content/scenes";
import { ownWords } from "@/lib/journey";

// Shown until a generated image exists for a scene.
const PLACEHOLDER_GRADIENTS = [
  "from-dusk-100 to-dusk-200",
  "from-dusk-200 to-dusk-300",
  "from-sand/60 to-dusk-200",
  "from-dusk-200 to-dusk-300",
  "from-dusk-300 to-dusk-400",
  "from-sand/50 to-dusk-300",
  "from-dusk-200 to-sand/60",
  "from-dusk-400 to-dusk-600",
  "from-dusk-300 to-sand/70",
];

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

async function downloadImage(url: string, name: string) {
  try {
    const blob = await (await fetch(url)).blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${name}.${EXT[blob.type] ?? "png"}`;
    a.click();
    URL.revokeObjectURL(a.href);
  } catch {
    window.open(url, "_blank");
  }
}

export function StoryRecap({ journey }: { journey: Journey }) {
  return (
    <section aria-label="Hikâyen">
      <h2 className="px-6 font-serif text-3xl text-dusk-900">Senin hikâyen</h2>
      <p className="mt-1 px-6 text-sm text-dusk-600">Sağa kaydır, sahneleri tek tek gör.</p>

      <div className="hide-scrollbar mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4">
        {/* A stopped journey shows only the scenes the person reached. */}
        {SCENE_ORDER.filter((id) => !journey.stopped || journey.answers[id] || journey.images[id]).map((id, i) => {
          const title = getScene(id).title;
          const image = journey.images[id];
          const answer = journey.answers[id];
          return (
            <article
              key={id}
              className="w-[78%] max-w-[320px] shrink-0 snap-center overflow-hidden rounded-3xl border border-dusk-200 bg-white/60 shadow-sm"
            >
              <div className="relative aspect-[9/16] w-full">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt={`${title} sahnesi`} className="h-full w-full object-cover" />
                ) : (
                  <div
                    className={`flex h-full w-full items-center justify-center bg-gradient-to-b ${PLACEHOLDER_GRADIENTS[i % PLACEHOLDER_GRADIENTS.length]}`}
                  >
                    <span className="font-serif text-2xl text-dusk-800/70">{title}</span>
                  </div>
                )}
                {image && (
                  <button
                    onClick={() => downloadImage(image, `kup-${i + 1}-${id}`)}
                    className="absolute right-3 top-3 rounded-full bg-dusk-900/70 px-3 py-1.5 text-xs text-dusk-50 backdrop-blur"
                  >
                    İndir
                  </button>
                )}
              </div>
              <div className="p-4">
                <p className="text-[11px] uppercase tracking-[0.2em] text-dusk-500">
                  {i + 1} / {SCENE_ORDER.length} · {title}
                </p>
                <p className="mt-2 font-serif text-lg leading-snug text-dusk-900">
                  {answer ? `“${ownWords(answer)}”` : "Bu sahneyi atladın."}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
