// Text generation through fal's openrouter/router (fal-ai/any-llm is deprecated).
import { ENDPOINTS } from "./config";
import { runFal } from "./fal";

type RouterOutput = { output?: string; error?: string };

export async function complete(opts: {
  model: string;
  system: string;
  prompt: string;
  maxTokens: number;
  temperature?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}): Promise<string> {
  const data = await runFal<RouterOutput>(
    ENDPOINTS.llm,
    {
      model: opts.model,
      system_prompt: opts.system,
      prompt: opts.prompt,
      max_tokens: opts.maxTokens,
      temperature: opts.temperature ?? 0.2,
    },
    opts.timeoutMs ?? 30_000,
    opts.signal,
  );
  if (data.error) throw new Error(`LLM error: ${data.error}`);
  if (typeof data.output !== "string" || !data.output.trim()) throw new Error("LLM returned no output");
  return data.output;
}

/** Parses the first JSON object in a model reply (tolerates ``` fences and chatter). */
export function parseJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}
