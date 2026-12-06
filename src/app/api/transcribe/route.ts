// POST multipart { sessionId, audio } → { text } | 400 | 429 | 502
// The person's spoken answer as Turkish text; "" when nothing was said. The text goes into the
// answer box and then through the usual /api/turn → /api/scene → /api/clip.
import { NextResponse } from "next/server";
import { checkCaps, clientIp, limiter } from "@/lib/ai/limits";
import { parseTranscribeForm, transcribe } from "@/lib/ai/transcribe";

export const maxDuration = 60;

export async function POST(request: Request) {
  const parsed = parseTranscribeForm(await request.formData().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { sessionId, audio } = parsed.value;

  const capped = checkCaps(limiter, "transcribe", sessionId, clientIp(request), 0);
  if (capped) return NextResponse.json({ error: capped }, { status: 429 });

  try {
    return NextResponse.json({ text: await transcribe(audio, request.signal) });
  } catch (err) {
    if (request.signal.aborted) return new NextResponse(null, { status: 499 });
    console.error("transcription failed", err);
    return NextResponse.json({ error: "Transcription failed" }, { status: 502 });
  }
}
