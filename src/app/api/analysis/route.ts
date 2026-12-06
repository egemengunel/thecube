// POST { sessionId, answers } → { analysis, distress } | 400 | 429 | 502
import { NextResponse } from "next/server";
import { parseAnalysisRequest } from "@/lib/validate";
import { readConfig } from "@/lib/ai/config";
import { analyse } from "@/lib/ai/analysis";
import { checkCaps, clientIp, limiter } from "@/lib/ai/limits";

export const maxDuration = 180;

export async function POST(request: Request) {
  const parsed = parseAnalysisRequest(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { sessionId, answers } = parsed.value;

  const capped = checkCaps(limiter, "analysis", sessionId, clientIp(request), readConfig().dailyImageCap);
  if (capped) return NextResponse.json({ error: capped }, { status: 429 });

  try {
    return NextResponse.json(await analyse(answers));
  } catch (err) {
    console.error("analysis failed", err);
    return NextResponse.json({ error: "Analysis failed" }, { status: 502 });
  }
}
