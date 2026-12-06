// POST { sessionId, sceneId, answer, previousImageUrl?, requestId? }
//   → { imageUrl } | { distress: "risk" } | 400 | 429 | 502
// answer = the whole scene text; a correction arrives as "…\nDüzeltme: …" with previousImageUrl =
// this scene's own image. The same requestId never generates (or costs) twice.
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { parseSceneRequest } from "@/lib/validate";
import type { SceneId } from "@/content/types";
import { readConfig } from "@/lib/ai/config";
import { getCard } from "@/lib/ai/scene-cards";
import { extract } from "@/lib/ai/extract";
import { cleanPhrase, resolveFields } from "@/lib/ai/fields";
import { keywordDistress } from "@/lib/ai/distress";
import { buildImagePrompt, splitCorrection } from "@/lib/ai/prompt";
import { generateImage } from "@/lib/ai/image";
import { SCENE_REFS } from "@/lib/ai/scene-refs";
import { checkCaps, clientIp, limiter } from "@/lib/ai/limits";
import { Deduper } from "@/lib/ai/dedupe";

export const maxDuration = 120;

type Outcome = { imageUrl: string } | { distress: "risk" };
const jobs = new Deduper<Outcome>();

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = parseSceneRequest(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { sessionId, sceneId, answer, previousImageUrl } = parsed.value;
  const requestId = typeof body?.requestId === "string" ? body.requestId.slice(0, 200) : "";

  // Script 2.2: a risk signal stops the flow; no image is made.
  if (keywordDistress(answer) === "risk") return NextResponse.json({ distress: "risk" });

  // Keyed on the content too, so a reused requestId with a different answer can't get a stale image.
  const key = createHash("sha256").update(JSON.stringify([sessionId, requestId, sceneId, answer, previousImageUrl ?? ""])).digest("hex");
  const cfg = readConfig();
  if (!jobs.has(key)) {
    const capped = checkCaps(limiter, "scene", sessionId, clientIp(request), cfg.dailyImageCap);
    if (capped) return NextResponse.json({ error: capped }, { status: 429 });
  }

  try {
    const outcome = await jobs.run(key, request.signal, (signal) => generate(sceneId, answer, previousImageUrl, signal));
    return NextResponse.json(outcome);
  } catch (err) {
    if (request.signal.aborted) return new NextResponse(null, { status: 499 });
    console.error("scene generation failed", err);
    return NextResponse.json({ error: "Image generation failed" }, { status: 502 });
  }
}

async function generate(sceneId: SceneId, answer: string, previous: string | undefined, signal: AbortSignal): Promise<Outcome> {
  const cfg = readConfig();
  const card = getCard(sceneId);
  const ex = await extract(sceneId, answer, signal);
  if (ex.distress === "risk") return { distress: "risk" };

  const { correction: rawCorrection } = splitCorrection(answer);
  const isCorrection = Boolean(rawCorrection && previous);
  // If the model didn't translate the correction, pass the person's words through (cleaned).
  const correction = isCorrection ? (ex.correction ?? cleanPhrase(rawCorrection)) : null;
  const sceneRef = isCorrection ? undefined : SCENE_REFS[sceneId];

  const prompt = buildImagePrompt({
    card,
    resolved: resolveFields(card, ex),
    hasSceneRef: Boolean(sceneRef),
    figureRefCount: cfg.figureRefs.length,
    hasPreviousImage: Boolean(previous),
    correction,
  });
  const imageUrls = [...(sceneRef ? [sceneRef] : []), ...cfg.figureRefs, ...(previous ? [previous] : [])];
  return { imageUrl: await generateImage(cfg, prompt, imageUrls, signal) };
}
