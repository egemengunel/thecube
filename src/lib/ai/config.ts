// Model choices and limits, all overridable from the environment (.env.local / Vercel env).
// Server-only: never import this from a client component.

export type ImageModel = "sunburst" | "klein";
export type SunburstQuality = "low" | "medium" | "high";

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
    // Comma-separated public URLs (fal storage) of the figure reference image(s).
    figureRefs: (env.FIGURE_REFERENCE_URLS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.startsWith("https://")),
    dailyImageCap: intFrom(env.DAILY_IMAGE_CAP, 300),
  };
}

export type AiConfig = ReturnType<typeof readConfig>;
