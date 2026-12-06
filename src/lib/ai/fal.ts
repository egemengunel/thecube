// The only place that talks to fal. Server-only: FAL_KEY never reaches the browser.
import { createFalClient, type FalClient } from "@fal-ai/client";
import { readConfig } from "./config";

let client: FalClient | null = null;

export function fal(): FalClient {
  if (client) return client;
  const { falKey } = readConfig();
  if (!falKey) throw new Error("FAL_KEY is not set");
  client = createFalClient({ credentials: falKey });
  return client;
}

/** Runs an endpoint through fal's queue and returns `data`. Logs model, time and outcome. */
export async function runFal<T>(
  endpoint: string,
  input: Record<string, unknown>,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<T> {
  const started = Date.now();
  try {
    const result = await fal().subscribe(endpoint, {
      input,
      abortSignal: signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs),
    });
    log({ endpoint, ms: Date.now() - started, ok: true, cost: costOf(result.data) });
    return result.data as T;
  } catch (err) {
    log({ endpoint, ms: Date.now() - started, ok: false, error: err instanceof Error ? err.message : String(err) });
    throw err;
  }
}

function costOf(data: unknown): number | undefined {
  const usage = (data as { usage?: { cost?: unknown } } | null)?.usage;
  return typeof usage?.cost === "number" ? usage.cost : undefined;
}

function log(entry: Record<string, unknown>) {
  // One JSON line per fal call, so spend can be estimated from the Vercel logs.
  console.info(JSON.stringify({ at: new Date().toISOString(), kind: "fal", ...entry }));
}
