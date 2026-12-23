import { config } from "@/lib/config";
import { wake } from "@/lib/wake";

// The API can take about a minute to wake on its free plan.
export const maxDuration = 90;

/**
 * Called by the public pages as they open, so the API is awake by the time a
 * visitor signs in, and once a day by the cron job in vercel.json. Answers with
 * a status only: there is nothing to read.
 */
export async function GET(request: Request): Promise<Response> {
  const status = await wake(config().apiUrl, request.headers.get("x-real-ip"));
  return new Response(null, { status, headers: { "cache-control": "no-store" } });
}
