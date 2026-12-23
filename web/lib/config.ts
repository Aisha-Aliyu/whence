/**
 * Server settings from environment variables. None of them is NEXT_PUBLIC_, so
 * none reaches the browser bundle. They are read when used, not at build time.
 */
export function config() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const apiUrl = process.env.API_URL;
  const siteUrl = process.env.SITE_URL;
  if (!supabaseUrl || !supabaseKey || !apiUrl || !siteUrl) {
    throw new Error(
      "Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, API_URL and SITE_URL (see .env.example).",
    );
  }
  return { supabaseUrl, supabaseKey, apiUrl: apiUrl.replace(/\/$/, ""), siteUrl };
}

/** The session cookies: httpOnly, so no script in the page can read them. */
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
