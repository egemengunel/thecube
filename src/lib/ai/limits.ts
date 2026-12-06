// Budget caps (design doc "Safety and budget"). In-memory: fine for the demo and a single
// server; on Vercel each instance keeps its own counts, so treat these as a soft guard and
// rely on the fal dashboard spending limit as the hard one. Swap the store for Upstash later.

export type Counter = { count: number; resetAt: number };

export class Limiter {
  private store = new Map<string, Counter>();
  constructor(private now: () => number = Date.now) {}

  /** Counts one hit; returns false (and doesn't count) when `max` is already reached. */
  hit(key: string, max: number, windowMs: number): boolean {
    const t = this.now();
    const c = this.store.get(key);
    if (!c || c.resetAt <= t) {
      this.store.set(key, { count: 1, resetAt: t + windowMs });
      this.sweep(t);
      return true;
    }
    if (c.count >= max) return false;
    c.count++;
    return true;
  }

  private sweep(t: number) {
    if (this.store.size < 5000) return;
    for (const [k, c] of this.store) if (c.resetAt <= t) this.store.delete(k);
  }
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Per session: 9 scenes + 9 corrections + a few retries. */
export const CAPS = {
  scene: { perSession: 22, perIpHour: 45 },
  turn: { perSession: 90, perIpHour: 200 },
  analysis: { perSession: 3, perIpHour: 8 },
  /** 9 clips + one redo per corrected scene. */
  clip: { perSession: 20, perIpHour: 40 },
  /** One recording per answer; follow-ups and retries included. */
  transcribe: { perSession: 150, perIpHour: 300 },
} as const;

export type Route = keyof typeof CAPS;

export function checkCaps(
  limiter: Limiter,
  route: Route,
  sessionId: string,
  ip: string,
  dailyCap: number,
): string | null {
  const caps = CAPS[route];
  if (!limiter.hit(`${route}:s:${sessionId}`, caps.perSession, DAY)) return "Session limit reached";
  if (!limiter.hit(`${route}:ip:${ip}`, caps.perIpHour, HOUR)) return "Too many requests, try again later";
  if (route === "scene" && !limiter.hit("scene:global", dailyCap, DAY)) return "Daily image limit reached";
  if (route === "clip" && !limiter.hit("clip:global", dailyCap, DAY)) return "Daily video limit reached";
  return null;
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();
}

/** Shared across requests in one server instance. */
export const limiter = new Limiter();
