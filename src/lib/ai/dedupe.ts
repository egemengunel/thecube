// One generation per request key: a refresh or React's dev double-run joins the running job or
// gets the finished result instead of paying again. The job is aborted only when every caller
// waiting for it has gone away. Failures are forgotten so a retry runs fresh.
// In-memory, per server instance (like the caps).

type Job<T> = {
  promise: Promise<T>;
  controller: AbortController;
  waiters: number;
  settled: boolean;
  expiresAt: number;
};

export class Deduper<T> {
  private jobs = new Map<string, Job<T>>();
  constructor(
    private ttlMs = 6 * 60 * 60 * 1000,
    private now: () => number = Date.now,
  ) {}

  has(key: string): boolean {
    const job = this.jobs.get(key);
    if (job && job.settled && job.expiresAt <= this.now()) this.jobs.delete(key);
    return this.jobs.has(key);
  }

  run(key: string, signal: AbortSignal | undefined, work: (signal: AbortSignal) => Promise<T>): Promise<T> {
    let job = this.has(key) ? this.jobs.get(key) : undefined;
    if (!job) {
      const controller = new AbortController();
      const created: Job<T> = {
        controller,
        waiters: 0,
        settled: false,
        expiresAt: Infinity,
        promise: Promise.resolve(),
      } as unknown as Job<T>;
      created.promise = work(controller.signal).then(
        (v) => {
          created.settled = true;
          created.expiresAt = this.now() + this.ttlMs;
          return v;
        },
        (err) => {
          this.jobs.delete(key);
          throw err;
        },
      );
      this.jobs.set(key, created);
      this.sweep();
      job = created;
    }
    return this.wait(job, signal);
  }

  private wait(job: Job<T>, signal: AbortSignal | undefined): Promise<T> {
    job.waiters++;
    if (!signal) return job.promise.finally(() => job.waiters--);
    return new Promise<T>((resolve, reject) => {
      const onAbort = () => {
        job.waiters--;
        if (job.waiters <= 0 && !job.settled) job.controller.abort();
        reject(new DOMException("Aborted", "AbortError"));
      };
      if (signal.aborted) return onAbort();
      signal.addEventListener("abort", onAbort, { once: true });
      job.promise.then(
        (v) => {
          signal.removeEventListener("abort", onAbort);
          job.waiters--;
          resolve(v);
        },
        (e) => {
          signal.removeEventListener("abort", onAbort);
          job.waiters--;
          reject(e);
        },
      );
    });
  }

  private sweep() {
    if (this.jobs.size < 2000) return;
    const t = this.now();
    for (const [k, j] of this.jobs) if (j.settled && j.expiresAt <= t) this.jobs.delete(k);
  }
}
