// POST { sessionId, sceneId, answer, toImageUrl, fromImageUrl?, requestId? }
//   → { videoUrl } | { videoUrl: null } (video turned off) | { distress: "risk" } | 400 | 429 | 502
// A clip from the previous scene's final image to this scene's final image (H3 Max). Call it once
// the scene's image is final (after the one correction, or when the person moves on), so a
// corrected image doesn't cost two clips. See docs/superpowers/specs/2026-12-06-dev-c-turn-api.md.
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { readConfig } from "@/lib/ai/config";
import { parseClipRequest } from "@/lib/ai/clip-request";
import { getCard } from "@/lib/ai/scene-cards";
import { extract } from "@/lib/ai/extract";
import { resolveFields } from "@/lib/ai/fields";
import { keywordDistress } from "@/lib/ai/distress";
import { clipPrompt, generateClip } from "@/lib/ai/video";
import { OPENING_FRAME } from "@/lib/ai/scene-refs";
import { checkCaps, clientIp, limiter } from "@/lib/ai/limits";
import { Deduper } from "@/lib/ai/dedupe";
import type { ClipRequest } from "@/lib/ai/clip-request";

export const maxDuration = 120;

type Outcome = { videoUrl: string } | { distress: "risk" };
const jobs = new Deduper<Outcome>();

export async function POST(request: Request) {
  const parsed = parseClipRequest(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const req = parsed.value;
  const cfg = readConfig();
  if (cfg.videoModel === "off") return NextResponse.json({ videoUrl: null });

  if (keywordDistress(req.answer) === "risk") return NextResponse.json({ distress: "risk" });

  const key = createHash("sha256")
    .update(JSON.stringify([req.sessionId, req.requestId, req.sceneId, req.answer, req.fromImageUrl ?? "", req.toImageUrl]))
    .digest("hex");
  if (!jobs.has(key)) {
    const capped = checkCaps(limiter, "clip", req.sessionId, clientIp(request), cfg.dailyClipCap);
    if (capped) return NextResponse.json({ error: capped }, { status: 429 });
  }

  try {
    return NextResponse.json(await jobs.run(key, request.signal, (signal) => generate(req, signal)));
  } catch (err) {
    if (request.signal.aborted) return new NextResponse(null, { status: 499 });
    console.error("clip generation failed", err);
    return NextResponse.json({ error: "Video generation failed" }, { status: 502 });
  }
}

async function generate(req: ClipRequest, signal: AbortSignal): Promise<Outcome> {
  const card = getCard(req.sceneId);
  // Same text as the scene's image request, so this is usually a cache hit.
  const ex = await extract(req.sceneId, req.answer, signal);
  if (ex.distress === "risk") return { distress: "risk" };
  const prompt = clipPrompt(req.sceneId, card, resolveFields(card, ex));
  const from = req.fromImageUrl ?? OPENING_FRAME;
  return { videoUrl: await generateClip(readConfig(), prompt, from, req.toImageUrl, signal) };
}
