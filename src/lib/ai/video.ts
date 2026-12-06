// Video clips between scene images (H3 Max image-to-video on fal). Each clip starts on the
// previous scene's final image and ends on this scene's final image, so played back to back the
// clips are one continuous walk: white room → exit → desert → … → horizon. The first clip
// starts on a plain white frame (OPENING_FRAME), as if opening one's eyes.
// Same rules as the images: no person, only what the person said (the end image already holds
// their details), photographic look.
import type { SceneId } from "@/content/types";
import { ENDPOINTS, VIDEO_PRICE_PER_SECOND, type AiConfig } from "./config";
import { runFal } from "./fal";
import { fillTemplate } from "./prompt";
import type { SceneCard } from "./scene-cards";
import type { ResolvedField } from "./fields";

/** How the camera gets from the previous image to this scene's image. */
export const CLIP_MOTION: Record<SceneId, string> = {
  room: "a soft white haze slowly clears, as if someone is opening their eyes, and the white room comes into focus around the camera",
  exit: "the camera stands still in the white room while an exit slowly appears in the wall, exactly as it looks at the end",
  desert: "the camera walks slowly through the exit, the white room falls away behind, and the open desert spreads out ahead",
  cube: "the camera walks slowly across the sand and an object comes into view ahead, then the camera stops a few steps from it",
  waterfall: "the camera turns and walks on across the sand, and a waterfall rises out of the desert ahead",
  garden: "the camera walks on, leaving the waterfall behind, toward a garden that opens up in the desert",
  horse: "the camera walks back out into the open desert, and a horse comes into view",
  storm: "the wind rises and the sky darkens, and a storm closes in around the horse and the camera",
  horizon: "the storm slowly settles and the air clears, and the camera walks on to where the desert ends",
};

const CLIP_RULES =
  "No people at all: no figure, no silhouette, no hands or other body parts, no shadows of a person, even if people are mentioned. No nudity. No injury, violence or blood. No text.";

export function clipPrompt(sceneId: SceneId, card: SceneCard, resolved: ResolvedField[]): string {
  return [
    "ONE CONTINUOUS TAKE, no cuts.",
    "Realistic photographic look, natural light, soft muted tones, first-person view at eye level, as if through the eyes of someone walking. Calm, slow, dreamlike.",
    "The video starts exactly on the first image and ends exactly on the last image.",
    `Movement: ${CLIP_MOTION[sceneId]}.`,
    `Where it ends: ${fillTemplate(card.template, resolved)}.`,
    "Do not add anything the last image does not show.",
    CLIP_RULES,
  ].join(" ");
}

export function clipRequest(cfg: AiConfig, prompt: string, fromImageUrl: string, toImageUrl: string) {
  const model = cfg.videoModel === "max" ? "max" : "turbo";
  return {
    endpoint: ENDPOINTS.video[model],
    input: {
      prompt,
      image_url: fromImageUrl,
      end_image_url: toImageUrl,
      duration: cfg.clipSeconds,
      resolution: cfg.clipResolution,
      enable_safety_checker: true,
    },
    estimatedCost: VIDEO_PRICE_PER_SECOND[model][cfg.clipResolution] * cfg.clipSeconds,
  };
}

type VideoOutput = { video?: { url?: string } };

const TIMEOUT_MS = 100_000;

export async function generateClip(cfg: AiConfig, prompt: string, fromImageUrl: string, toImageUrl: string, signal?: AbortSignal): Promise<string> {
  const { endpoint, input, estimatedCost } = clipRequest(cfg, prompt, fromImageUrl, toImageUrl);
  const data = await runFal<VideoOutput>(endpoint, input, TIMEOUT_MS, signal);
  console.info(JSON.stringify({ at: new Date().toISOString(), kind: "clip", endpoint, seconds: cfg.clipSeconds, resolution: cfg.clipResolution, estimatedCost }));
  const url = data.video?.url;
  if (!url) throw new Error("No video returned");
  return url;
}
