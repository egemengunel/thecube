// POST { sessionId, sceneId, answer, followUpsAsked } →
//   { followUp: { id, text } | null, confirmation: string | null, short: boolean, distress } | 400 | 429 | 502
// Called after every answer inside a scene. See docs/superpowers/specs/2026-12-06-dev-c-turn-api.md.
import { NextResponse } from "next/server";
import { readConfig } from "@/lib/ai/config";
import { parseTurnRequest } from "@/lib/ai/turn-request";
import { getCard } from "@/lib/ai/scene-cards";
import { extract } from "@/lib/ai/extract";
import { maxDistress, resolveFields } from "@/lib/ai/fields";
import { keywordDistress } from "@/lib/ai/distress";
import { confirmation, isShortAnswer, nextFollowUp } from "@/lib/ai/turn";
import { checkCaps, clientIp, limiter } from "@/lib/ai/limits";

export const maxDuration = 45;

export async function POST(request: Request) {
  const parsed = parseTurnRequest(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { sessionId, sceneId, answer, followUpsAsked } = parsed.value;

  const capped = checkCaps(limiter, "turn", sessionId, clientIp(request), readConfig().dailyImageCap);
  if (capped) return NextResponse.json({ error: capped }, { status: 429 });

  const keyword = keywordDistress(answer);
  // Risk: stop immediately, don't spend a model call on it.
  if (keyword === "risk") return NextResponse.json({ followUp: null, confirmation: null, short: false, distress: "risk" });

  try {
    const card = getCard(sceneId);
    const ex = await extract(sceneId, answer, request.signal);
    const resolved = resolveFields(card, ex);
    return NextResponse.json({
      followUp: nextFollowUp(card, resolved, followUpsAsked),
      confirmation: confirmation(resolved, answer),
      short: isShortAnswer(lastAnswer(answer)),
      distress: maxDistress(ex.distress, keyword),
    });
  } catch (err) {
    console.error("turn failed", err);
    return NextResponse.json({ error: "Turn failed" }, { status: 502 });
  }
}

/** The person's latest answer: the last non-empty line that isn't a guide question. */
function lastAnswer(transcript: string): string {
  const lines = transcript.split("\n").map((l) => l.trim()).filter(Boolean);
  const last = lines.at(-1) ?? "";
  return last.replace(/^(Cevap|Sen)\s*:\s*/i, "");
}
