import { headers } from "next/headers";
import { RateLimiter } from "./rate-limit";

/*
 * Per-IP limits for form posts, checked inside the server actions so a refused
 * form gets a normal error message. The address comes from x-real-ip, which
 * Vercel's edge sets itself, so a client cannot choose its own. Without one, as
 * in local development, nothing is counted rather than everyone sharing a count.
 */

const limits = {
  "sign-in": new RateLimiter(10, 15 * 60_000),
  form: new RateLimiter(100, 60 * 60_000),
};

/** A message to show when this address has posted too often, otherwise null. */
export async function tooOften(kind: keyof typeof limits): Promise<string | null> {
  const ip = (await headers()).get("x-real-ip");
  if (!ip) return null;
  const wait = limits[kind].hit(ip);
  return wait ? `Too many attempts. Try again in ${Math.ceil(wait / 60)} minutes.` : null;
}
