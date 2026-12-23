import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { config, cookieOptions, timedFetch } from "./config";

/**
 * Supabase Auth for server components, server actions and route handlers. There
 * is no Supabase client in the browser: the session lives in httpOnly cookies.
 */
export async function supabase() {
  const { supabaseUrl, supabaseKey } = config();
  const store = await cookies();
  return createServerClient(supabaseUrl, supabaseKey, {
    global: { fetch: timedFetch },
    cookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server components cannot set cookies. proxy.ts refreshes the session.
        }
      },
    },
  });
}

/** The signed-in user's access token, or null. The API verifies it on every call. */
export async function accessToken(): Promise<string | null> {
  const client = await supabase();
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}
