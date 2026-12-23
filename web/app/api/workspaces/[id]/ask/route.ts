import { type NextRequest, NextResponse } from "next/server";
import { ApiError, api } from "@/lib/api";
import { Id, Question } from "@/lib/schemas";

/**
 * Passes a question to the API and streams its Server-Sent Events back to the
 * browser unchanged. The browser never sees the access token or the API's
 * address: both stay on this server.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // Cookies are SameSite=Lax, and a cross-site form cannot send JSON. Checking
  // the origin as well closes the door on cross-site requests.
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return error(403, "forbidden", "This request came from another site.");
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return error(415, "unsupported_type", "Send the question as JSON.");
  }
  const { id } = await params;
  if (!Id.safeParse(id).success) return error(404, "not_found", "Workspace not found.");
  const body = Question.safeParse(await request.json().catch(() => null));
  if (!body.success) return error(422, "invalid_request", "Ask a question of 3 to 1,000 characters.");

  try {
    const upstream = await api(`/v1/workspaces/${id}/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body.data),
      timeoutMs: 150_000,
    });
    return new Response(upstream.body, {
      headers: { "content-type": "text/event-stream", "cache-control": "no-store" },
    });
  } catch (failure) {
    if (failure instanceof ApiError) return error(failure.status, failure.code, failure.message);
    throw failure;
  }
}

function error(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}
