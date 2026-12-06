// Speech → text for the answers (Wizper, Whisper v3 on fal). The text then goes through the same
// pipeline as a typed answer: /api/turn → /api/scene → /api/clip. The recording is uploaded to fal
// storage (fal can't take it inline) with a short expiry, and never stored by us.
import { ENDPOINTS } from "./config";
import { fal, runFal } from "./fal";

/** Recorder formats: WebM/Ogg Opus (Chrome, Firefox), MP4/AAC (Safari), plus common files. */
export const AUDIO_TYPES = ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/x-m4a", "audio/aac"] as const;
/** ~8 MB is several minutes of speech at recorder bitrates. */
export const MAX_AUDIO_BYTES = 8 * 1024 * 1024;
const MIN_AUDIO_BYTES = 1000;

export type TranscribeInput = { sessionId: string; audio: File };

export function parseTranscribeForm(form: FormData | null): { ok: true; value: TranscribeInput } | { ok: false; error: string } {
  if (!form) return { ok: false, error: "Send multipart form data" };
  const sessionId = form.get("sessionId");
  if (typeof sessionId !== "string" || sessionId.length === 0 || sessionId.length > 100) return { ok: false, error: "Missing sessionId" };
  const audio = form.get("audio");
  if (!(audio instanceof File)) return { ok: false, error: "Missing audio" };
  const type = audio.type.split(";")[0].trim().toLowerCase();
  if (!(AUDIO_TYPES as readonly string[]).includes(type)) return { ok: false, error: "Unsupported audio type" };
  if (audio.size < MIN_AUDIO_BYTES) return { ok: false, error: "Recording is empty" };
  if (audio.size > MAX_AUDIO_BYTES) return { ok: false, error: "Recording is too long" };
  return { ok: true, value: { sessionId, audio } };
}

// Whisper "hears" these subtitle credits in silence or noise (from its training data). If the
// whole transcript is one of them, nothing was said.
const HALLUCINATIONS = [
  "altyazı m.k.",
  "altyazı m.k",
  "altyazı",
  "izlediğiniz için teşekkürler",
  "izlediğiniz için teşekkür ederim",
  "abone olmayı unutmayın",
  "beğenmeyi ve abone olmayı unutmayın",
  "teşekkürler",
];

export function cleanTranscript(text: string): string {
  const t = text.replace(/\s+/g, " ").trim();
  const bare = t.toLocaleLowerCase("tr").replace(/[\s.!…]+$/u, "").replace(/^[\s.!…]+/u, "");
  if (!bare || HALLUCINATIONS.some((h) => bare === h.replace(/[.]+$/, ""))) return "";
  return t;
}

const TIMEOUT_MS = 45_000;

export async function transcribe(audio: File, signal?: AbortSignal): Promise<string> {
  const url = await fal().storage.upload(audio, { lifecycle: { expiresIn: 600 } });
  const data = await runFal<{ text?: string }>(ENDPOINTS.stt, { audio_url: url, language: "tr", task: "transcribe" }, TIMEOUT_MS, signal);
  return cleanTranscript(data.text ?? "");
}
