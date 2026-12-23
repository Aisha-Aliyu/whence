import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions } from "./lib/config";
import { RateLimiter } from "./lib/rate-limit";

/**
 * Runs before every page and API request:
 * 1. limits form posts per IP address (sign-in tightly, everything else at 100 an hour),
 * 2. sets a Content-Security-Policy with a fresh nonce, so only our scripts run,
 * 3. refreshes the Supabase session cookies, and
 * 4. sends signed-out visitors of /workspaces to sign in.
 */

const signInLimit = new RateLimiter(10, 15 * 60_000);
const postLimit = new RateLimiter(100, 60 * 60_000);
const AUTH_PAGES = ["/sign-in", "/sign-up"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (request.method === "POST") {
    const ip = clientIp(request);
    const wait = AUTH_PAGES.includes(pathname) ? signInLimit.hit(ip) : postLimit.hit(ip);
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
    const { data } = await client.auth.getClaims();
    signedIn = Boolean(data?.claims?.sub);
  }

  const isPrivate = pathname.startsWith("/workspaces") || pathname.startsWith("/api/");
  if (isPrivate && !signedIn) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: { code: "signed_out", message: "Your session ended. Sign in again." } },
        { status: 401 },
      );
    }
    const target = new URL("/sign-in", request.url);
    target.searchParams.set("next", pathname);
    return NextResponse.redirect(target);
  }
  if (signedIn && AUTH_PAGES.includes(pathname) && request.method === "GET") {
    return NextResponse.redirect(new URL("/workspaces", request.url));
  }

  response.headers.set("Content-Security-Policy", csp);
  return response;
}

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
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
