// Listening page for the team: every guide clip, plus voice samples for comparison.
// Not linked from the app. Open /voices.
import { readdirSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import manifest from "@/content/voice-manifest.json";
import { clipFile, voiceClips } from "@/content/voice";

export const metadata: Metadata = { title: "Küp · Sesler" };

function sampleFiles(): string[] {
  try {
    return readdirSync(path.join(process.cwd(), "public/audio/samples"))
      .filter((f) => f.endsWith(".mp3"))
      .sort();
  } catch {
    return [];
  }
}

export default function VoicesPage() {
  const clips = voiceClips();
  const recorded = (manifest as { clips: Record<string, string> }).clips;
  const samples = sampleFiles();

  return (
    <main className="min-h-dvh bg-neutral-950 px-6 py-10 text-neutral-100 sm:px-12">
      <div className="mx-auto flex max-w-3xl flex-col gap-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold">Rehber sesleri</h1>
          <p className="text-sm text-neutral-400">
            Şu anki ses: <b className="text-neutral-200">{(manifest as { voice: string }).voice || "yok"}</b> ·{" "}
            {Object.keys(recorded).length}/{clips.length} kayıt
          </p>
        </header>

        {samples.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">Ses karşılaştırması</h2>
            <p className="text-sm text-neutral-400">Aynı cümle, farklı modeller ve sesler.</p>
            <ul className="flex flex-col gap-3">
              {samples.map((f) => (
                <li key={f} className="flex flex-col gap-1 rounded-xl bg-neutral-900 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="font-mono text-sm">{f.replace(".mp3", "")}</span>
                  <audio controls preload="none" src={`/audio/samples/${f}`} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Tüm kayıtlar (akış sırasıyla)</h2>
          <ul className="flex flex-col gap-2">
            {clips.map((c) => (
              <li key={c.id} className="flex flex-col gap-2 rounded-xl bg-neutral-900 p-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-base">{c.text}</span>
                  <span className="shrink-0 font-mono text-xs text-neutral-500">{c.id}</span>
                </div>
                {recorded[c.id] ? (
                  <audio controls preload="none" src={clipFile(c.id)} className="w-full" />
                ) : (
                  <span className="text-xs text-amber-400">Kayıt yok</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
