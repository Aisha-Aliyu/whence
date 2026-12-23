/**
 * Fixed-window request counts per key, in the memory of one server instance.
 * Best effort on a serverless host, where instances come and go: the API's
 * per-user limits and Supabase Auth's own limits stay in force behind it.
 */
export class RateLimiter {
  private counts = new Map<string, { start: number; count: number }>();
  private limit: number;
  private windowMs: number;
  private now: () => number;

  constructor(limit: number, windowMs: number, now: () => number = Date.now) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
  }

  /** Counts one request. Returns 0 when it may go ahead, or the seconds to wait. */
  hit(key: string): number {
    const now = this.now();
    let entry = this.counts.get(key);
    if (!entry || now - entry.start >= this.windowMs) entry = { start: now, count: 0 };
    if (entry.count >= this.limit) {
      return Math.max(1, Math.ceil((entry.start + this.windowMs - now) / 1000));
    }
    entry.count += 1;
    this.counts.set(key, entry);
    if (this.counts.size > 10_000) {
      for (const [k, v] of this.counts) if (now - v.start >= this.windowMs) this.counts.delete(k);
    }
    return 0;
  }
}
