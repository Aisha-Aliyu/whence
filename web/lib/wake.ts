import { RateLimiter } from "./rate-limit.ts";

const perAddress = new RateLimiter(30, 60 * 60_000);

/**
 * Wakes the API, which sleeps after 15 idle minutes on Render's free plan. It
 * calls the API's readiness check, which also runs a database query, so the
 * same call keeps Supabase from pausing the project. Returns the status to
 * answer with: 204 when the API and its database replied, 503 when they did not
 * in time, 429 when this address called too often.
 */
export async function wake(
  apiUrl: string,
  ip: string | null,
  send: typeof fetch = fetch,
  limiter: RateLimiter = perAddress,
): Promise<number> {
  if (ip && limiter.hit(ip)) return 429;
  try {
    const response = await send(`${apiUrl}/readyz`, {
      cache: "no-store",
      signal: AbortSignal.timeout(80_000),
    });
    return response.ok ? 204 : 503;
  } catch {
    return 503;
  }
}
