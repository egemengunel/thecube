// Generates the narration/question audio once with fal.ai.
//
//   npm run voice -- --samples                 # one sentence in several voices → public/audio/samples/
//   npm run voice -- --voice minimax:Calm_Woman # all clips (skips unchanged ones)
//   npm run voice -- --voice gemini:Sulafat      # Gemini 2.5 Pro TTS (also gemini-flash:, eleven2:, eleven3:, xai:)
//   npm run voice -- --voice xai:ara --force    # regenerate everything
//
// Needs FAL_KEY in .env.local.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fal } from "@fal-ai/client";
import { hashText, speechOf, voiceClips, type VoiceClip } from "../src/content/voice";

const ROOT = path.resolve(import.meta.dirname, "..");
const AUDIO_DIR = path.join(ROOT, "public/audio");
const MANIFEST = path.join(ROOT, "src/content/voice-manifest.json");

const SAMPLE_TEXT =
  "Rahat bir yere otur. Ayaklarını yere bas. İstersen gözlerini kapat, istemezsen önünde bir noktaya bak. Şimdi dikkatini yavaşça kendine çevir. Kendini bembeyaz bir odada buluyorsun. Kapısı yok, penceresi yok. Etrafına bak. Oda nasıl?";

// Delivery direction for models that take one (Gemini).
const STYLE =
  "You are a therapist guiding a calm meditation in a quiet therapy room. Speak Turkish slowly, softly and steadily, in a low, warm, reassuring voice that makes the listener feel completely safe. Flowing and unhurried, with gentle natural pauses between sentences and after questions. No excitement, no performance, no smiling voice: grounded and serene.";

const SAMPLE_VOICES = ["xai:eve"];

type Manifest = { voice: string; clips: Record<string, string> };

function loadKey() {
  const envFile = path.join(ROOT, ".env.local");
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  if (!process.env.FAL_KEY) {
    console.error("FAL_KEY is missing. Add it to .env.local (see .env.example).");
    process.exit(1);
  }
  fal.config({ credentials: process.env.FAL_KEY });
}

async function synthesize(voice: string, text: string): Promise<string> {
  const [provider, name] = voice.split(":");
  if (provider === "minimax") {
    const r = await fal.subscribe("fal-ai/minimax/speech-2.8-hd", {
      input: {
        prompt: text,
        voice_setting: { voice_id: name, speed: 0.82 },
        language_boost: "Turkish",
        output_format: "url",
      },
    });
    return (r.data as { audio: { url: string } }).audio.url;
  }
  if (provider === "gemini" || provider === "gemini-flash") {
    const r = await fal.subscribe("fal-ai/gemini-tts", {
      input: {
        prompt: text,
        style_instructions: STYLE,
        voice: name,
        model: provider === "gemini" ? "gemini-2.5-pro-tts" : "gemini-2.5-flash-tts",
        language_code: "Turkish (Turkey)",
        output_format: "mp3",
      } as never,
    });
    return (r.data as { audio: { url: string } }).audio.url;
  }
  if (provider === "eleven2" || provider === "eleven3") {
    const endpoint =
      provider === "eleven2" ? "fal-ai/elevenlabs/tts/multilingual-v2" : "fal-ai/elevenlabs/tts/eleven-v3";
    const r = await fal.subscribe(endpoint, {
      input: { text, voice: name, language_code: "tr", stability: 0.75, ...(provider === "eleven2" ? { speed: 0.8 } : {}) } as never,
    });
    return (r.data as { audio: { url: string } }).audio.url;
  }
  if (provider === "xai") {
    // Calmer delivery: read slowly, and breathe between sentences.
    // Breathe only at sentence ends, not after a mid-sentence "…".
    const calm = `<slow>${text.replace(/([.?!]) +(?=\S)/g, "$1 [pause] ")}</slow>`;
    const r = await fal.subscribe("xai/tts/v1", { input: { text: calm, voice: name as "ara", language: "tr" } });
    return (r.data as { audio: { url: string } }).audio.url;
  }
  throw new Error(`Unknown voice provider in "${voice}" (minimax|xai|gemini|gemini-flash|eleven2|eleven3:<voice>)`);
}

async function download(url: string, file: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed ${res.status} for ${url}`);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

async function inBatches<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn));
}

async function samples() {
  await inBatches(SAMPLE_VOICES, 4, async (voice) => {
    const file = path.join(AUDIO_DIR, "samples", `${voice.replace(":", "-")}.mp3`);
    try {
      await download(await synthesize(voice, SAMPLE_TEXT), file);
      console.log(`ok    ${voice}  →  http://localhost:3000/audio/samples/${path.basename(file)}`);
    } catch (e) {
      console.log(`fail  ${voice}  ${(e as Error).message}`);
    }
  });
}

async function all(voice: string, force: boolean) {
  const old: Manifest = existsSync(MANIFEST)
    ? JSON.parse(readFileSync(MANIFEST, "utf8"))
    : { voice, clips: {} };
  const sameVoice = old.voice === voice && !force;
  const manifest: Manifest = { voice, clips: sameVoice ? { ...old.clips } : {} };

  const todo = voiceClips().filter(
    (c) => !(sameVoice && old.clips[c.id] === hashText(speechOf(c)) && existsSync(path.join(AUDIO_DIR, `${c.id}.mp3`))),
  );
  console.log(`${todo.length} clips to generate with ${voice}`);

  const failed: VoiceClip[] = [];
  // Write the manifest as we go, so an interrupted run never leaves old hashes over new audio.
  const save = () => writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  for (const c of todo) delete manifest.clips[c.id];
  save();
  await inBatches(todo, 4, async (clip) => {
    try {
      await download(await synthesize(voice, speechOf(clip)), path.join(AUDIO_DIR, `${clip.id}.mp3`));
      manifest.clips[clip.id] = hashText(speechOf(clip));
      save();
      console.log(`ok    ${clip.id}`);
    } catch (e) {
      failed.push(clip);
      console.log(`fail  ${clip.id}  ${(e as Error).message}`);
    }
  });

  // Drop clips that no longer exist in the content.
  const live = new Set(voiceClips().map((c) => c.id));
  for (const id of Object.keys(manifest.clips)) if (!live.has(id)) delete manifest.clips[id];

  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`\nmanifest: ${Object.keys(manifest.clips).length} clips, ${failed.length} failed`);
  if (failed.length) process.exitCode = 1;
}

const args = process.argv.slice(2);
loadKey();
if (args.includes("--samples")) {
  await samples();
} else {
  const i = args.indexOf("--voice");
  if (i === -1 || !args[i + 1]) {
    console.error("Usage: npm run voice -- --samples | --voice minimax:<id>|xai:<id> [--force]");
    process.exit(1);
  }
  await all(args[i + 1], args.includes("--force"));
}
