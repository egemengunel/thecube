// STUB — Dev C replaces the body, keep the contract.
// POST { sessionId, answers } → { analysis, distress } | 400 { error }
import { NextResponse } from "next/server";
import { parseAnalysisRequest } from "@/lib/validate";

export async function POST(request: Request) {
  const parsed = parseAnalysisRequest(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  await new Promise((r) => setTimeout(r, 1500));
  return NextResponse.json({
    analysis: "(Örnek analiz) Terapist ajanı henüz bağlanmadı. Bu metin Dev C'nin analizi gelene kadar yer tutucudur.",
    distress: false,
  });
}
