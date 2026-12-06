// Image generation on fal: GPT Image 2.5 Sunburst (default) or FLUX 3 Klein (IMAGE_MODEL=klein).
import { ENDPOINTS, IMAGE_SIZE, type AiConfig } from "./config";
import { runFal } from "./fal";

type ImagesOutput = { images?: { url?: string }[]; has_nsfw_concepts?: boolean[] };

const TIMEOUT_MS = 100_000;

export function imageRequest(cfg: AiConfig, prompt: string, imageUrls: string[]) {
  const edit = imageUrls.length > 0;
  const common: Record<string, unknown> = {
    prompt,
    image_size: IMAGE_SIZE,
    num_images: 1,
    output_format: "jpeg",
    enable_safety_checker: true,
    ...(edit ? { image_urls: imageUrls } : {}),
  };
  if (cfg.imageModel === "klein") {
    return {
      endpoint: edit ? ENDPOINTS.klein.edit : ENDPOINTS.klein.textToImage,
      // Prompt expansion could reintroduce things our prompt deliberately leaves out.
      input: { ...common, enable_prompt_expansion: false },
    };
  }
  return {
    endpoint: edit ? ENDPOINTS.sunburst.edit : ENDPOINTS.sunburst.textToImage,
    input: { ...common, quality: cfg.sunburstQuality },
  };
}

export async function generateImage(cfg: AiConfig, prompt: string, imageUrls: string[], signal?: AbortSignal): Promise<string> {
  const { endpoint, input } = imageRequest(cfg, prompt, imageUrls);
  const data = await runFal<ImagesOutput>(endpoint, input, TIMEOUT_MS, signal);
  if (data.has_nsfw_concepts?.[0]) throw new Error("Image flagged by the safety checker");
  const url = data.images?.[0]?.url;
  if (!url) throw new Error("No image returned");
  return url;
}
