// Model choices and limits, all overridable from the environment (.env.local / Vercel env).
// Server-only: never import this from a client component.

export type ImageModel = "sunburst" | "klein";
export type SunburstQuality = "low" | "medium" | "high";
export type VideoModel = "turbo" | "max" | "off";
export type ClipResolution = "480P" | "768P" | "1080P";

/** fal list prices, USD per second of video (2026-12-06), for the spend log. */
export const VIDEO_PRICE_PER_SECOND: Record<"turbo" | "max", Record<ClipResolution, number>> = {
  turbo: { "480P": 0.025, "768P": 0.04, "1080P": 0.08 },
  max: { "480P": 0.05, "768P": 0.08, "1080P": 0.16 },
};

/** fal endpoint ids, verified on fal.ai on 2026-12-06. */
export const ENDPOINTS = {
  sunburst: {
    edit: "openai/gpt-image-2.5/sunburst/edit",
    textToImage: "openai/gpt-image-2.5/sunburst/text-to-image",
  },
  klein: {
    edit: "blackforestlabs/flux-3/klein/edit-image",
    textToImage: "blackforestlabs/flux-3/klein/text-to-image",
  },
  // H3 Max image-to-video takes a first and a last frame (end_image_url).
  video: {
    turbo: "minimax/h3-max-turbo/image-to-video",
    max: "minimax/h3-max/image-to-video",
  },
  // Whisper v3 (fal edition): Turkish verified live, takes WebM (Chrome/Firefox) and MP4 (Safari).
  stt: "fal-ai/wizper",
  llm: "openrouter/router",
} as const;

/** 9:16 portrait; both sides are multiples of 16 (Sunburst requires it). */
export const IMAGE_SIZE = { width: 864, height: 1536 } as const;

type Env = Record<string, string | undefined>;

function intFrom(v: string | undefined, fallback: number): number {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function readConfig(env: Env = process.env) {
  const quality = env.SUNBURST_QUALITY;
  return {
    falKey: env.FAL_KEY ?? "",
    // Sunburst for real users, Klein for development: Sunburst at "high" (fal's default)
    // costs ~5x more per image, so quality is set explicitly.
    imageModel: (env.IMAGE_MODEL === "klein" ? "klein" : "sunburst") as ImageModel,
    sunburstQuality: (quality === "low" || quality === "high" ? quality : "medium") as SunburstQuality,
    // OpenRouter slugs through fal's openrouter/router, verified 2026-12-06. Haiku 4.5 copies the
    // person's words literally (extraction); Sonnet 4.5 writes the reading. gemini-2.5-flash is gone,
    // claude-sonnet-5.5 needs reasoning mode on this endpoint.
    turnModel: env.LLM_MODEL || "anthropic/claude-haiku-4.5",
    analysisModel: env.ANALYSIS_MODEL || env.LLM_MODEL || "anthropic/claude-sonnet-4.5",
    dailyImageCap: intFrom(env.DAILY_IMAGE_CAP, 300),
    // Video clips between scenes (H3 Max). Turbo 768P 10 s ≈ $0.40 a clip, ≈ $3.60 a full play.
    videoModel: (env.VIDEO_MODEL === "off" || env.VIDEO_MODEL === "max" ? env.VIDEO_MODEL : "turbo") as VideoModel,
    clipSeconds: Math.min(15, Math.max(5, intFrom(env.CLIP_SECONDS, 10))),
    clipResolution: (env.CLIP_RESOLUTION === "480P" || env.CLIP_RESOLUTION === "1080P" ? env.CLIP_RESOLUTION : "768P") as ClipResolution,
    dailyClipCap: intFrom(env.DAILY_CLIP_CAP, 150),
  };
}

export type AiConfig = ReturnType<typeof readConfig>;
