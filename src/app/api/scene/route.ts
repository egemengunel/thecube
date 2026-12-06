// STUB — Dev C replaces the body, keep the contract.
// POST { sessionId, sceneId, answer, previousImageUrl? } → { imageUrl } | 400 { error }
import { NextResponse } from "next/server";
import { getScene } from "@/content/scenes";
import { parseSceneRequest } from "@/lib/validate";

export async function POST(request: Request) {
  const parsed = parseSceneRequest(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  await new Promise((r) => setTimeout(r, 2000)); // pretend to generate
  return NextResponse.json({ imageUrl: getScene(parsed.value.sceneId).baseImage });
}
