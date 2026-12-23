import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, timedFetch } from "./lib/config";
import { RateLimiter } from "./lib/rate-limit";

/**
 * Runs before every page and API request:
 * 1. limits posts to /api/ per IP address (forms check their own limits),
 * 2. sets a Content-Security-Policy with a fresh nonce, so only our scripts run,
 * 3. refreshes the Supabase session cookies, and
 * 4. sends signed-out visitors of /workspaces to sign in.
 */

const apiLimit = new RateLimiter(100, 60 * 60_000);
const AUTH_PAGES = ["/sign-in", "/sign-up"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Vercel's edge sets x-real-ip itself. Without it nothing is counted, so
  // unrelated visitors never share one count.
  const ip = request.headers.get("x-real-ip");
  if (request.method === "POST" && pathname.startsWith("/api/") && ip) {
    const wait = apiLimit.hit(ip);
    if (wait) {
      return NextResponse.json(
        { error: { code: "rate_limited", message: `Too many requests. Try again in ${wait} seconds.` } },
        { status: 429, headers: { "Retry-After": String(wait) } },
      );
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const csp = contentSecurityPolicy(nonce);
  const forward = () => {
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    headers.set("content-security-policy", csp); // Next.js adds the nonce to its scripts
    return NextResponse.next({ request: { headers } });
  };
  let response = forward();

  let signedIn = false;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (url && key) {
    const client = createServerClient(url, key, {
      global: { fetch: timedFetch },
      cookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = forward();
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
        },
      },
    });
    // Verifies the token's signature, and refreshes it when it has expired.
    // A timeout or an outage counts as signed out.
    const { data } = await client.auth.getClaims().catch(() => ({ data: null }));
    signedIn = Boolean(data?.claims?.sub);
  }

  const isPrivate =
    pathname.startsWith("/workspaces") || (pathname.startsWith("/api/") && pathname !== "/api/wake");
  if (isPrivate && !signedIn) {
    if (pathname.startsWith("/api/")) {
      return withCookies(
        NextResponse.json(
          { error: { code: "signed_out", message: "Your session ended. Sign in again." } },
          { status: 401 },
        ),
        response,
      );
    }
    const target = new URL("/sign-in", request.url);
    target.searchParams.set("next", pathname);
    return withCookies(NextResponse.redirect(target), response);
  }
  if (signedIn && AUTH_PAGES.includes(pathname) && request.method === "GET") {
    return withCookies(NextResponse.redirect(new URL("/workspaces", request.url)), response);
  }

  response.headers.set("Content-Security-Policy", csp);
  return response;
}

/** Keeps refreshed or cleared session cookies on a response we return early. */
function withCookies(early: NextResponse, from: NextResponse): NextResponse {
  for (const cookie of from.cookies.getAll()) early.cookies.set(cookie);
  return early;
}

function contentSecurityPolicy(nonce: string): string {
  const dev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${dev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export const config = {
  // Pages and API routes. Static files need no policy and no session.
  matcher: ["/((?!_next/static|_next/image|icons\\.svg|icon\\.svg|favicon\\.ico).*)"],
};
