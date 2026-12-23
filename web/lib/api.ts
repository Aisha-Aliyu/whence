import { redirect } from "next/navigation";
import { cache } from "react";
import { config } from "./config";
import { accessToken } from "./supabase";

/**
 * Calls to the Whence API from the server, with the signed-in user's token.
 * The API checks the token, the user's membership and role on every call, so
 * nothing here decides who may see what.
 */

export type Role = "owner" | "admin" | "member";
export type Workspace = { id: string; name: string; role: Role; created_at: string };
export type DocumentRow = {
  id: string;
  name: string;
  kind: "pdf" | "markdown" | "text";
  size_bytes: number;
  pages: number | null;
  passages: number;
  status: "processing" | "ready" | "failed";
  created_at: string;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<Response> {
  const token = await accessToken();
  if (!token) throw new ApiError(401, "signed_out", "Your session ended. Sign in again.");
  // Long enough for the API to wake: about a minute on Render's free plan.
  const { timeoutMs = 70_000, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(`${config().apiUrl}${path}`, {
      ...rest,
      headers: { ...rest.headers, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(503, "unreachable", "Whence did not answer in time. The server may still be starting, so try again in a minute.");
  }
  if (!response.ok) throw await toError(response);
  return response;
}

async function toError(response: Response): Promise<ApiError> {
  try {
    const { error } = (await response.json()) as { error: { code: string; message: string } };
    if (typeof error.code === "string" && typeof error.message === "string") {
      return new ApiError(response.status, error.code, error.message);
    }
  } catch {
    // Not our error format: fall through to a generic message.
  }
  return new ApiError(response.status, "error", "Something went wrong. Try again.");
}

/** Sends a signed-out user to sign in, and lets other errors through. */
export async function signedIn<T>(call: Promise<T>): Promise<T> {
  try {
    return await call;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/sign-in");
    throw error;
  }
}

/** The message to show for a failed action. API messages are written for users. */
export function messageFor(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Try again.";
}

const json = { "content-type": "application/json" };

// cache: the sidebar, the phone menu and the page share one fetch per request.
export const listWorkspaces = cache(async (): Promise<Workspace[]> => (await api("/v1/workspaces")).json());

export const getWorkspace = async (id: string): Promise<Workspace> =>
  (await api(`/v1/workspaces/${id}`)).json();

export const createWorkspace = async (name: string): Promise<Workspace> =>
  (await api("/v1/workspaces", { method: "POST", headers: json, body: JSON.stringify({ name }) })).json();

export const deleteWorkspace = async (id: string): Promise<void> => {
  await api(`/v1/workspaces/${id}`, { method: "DELETE" });
};

export const listDocuments = async (id: string): Promise<DocumentRow[]> =>
  (await api(`/v1/workspaces/${id}/documents`)).json();

export const uploadDocument = async (
  id: string,
  name: string,
  bytes: ArrayBuffer,
): Promise<DocumentRow> =>
  (
    await api(`/v1/workspaces/${id}/documents?name=${encodeURIComponent(name)}`, {
      method: "POST",
      headers: { "content-type": "application/octet-stream" },
      body: bytes,
      timeoutMs: 120_000,
    })
  ).json();

export const deleteDocument = async (id: string, documentId: string): Promise<void> => {
  await api(`/v1/workspaces/${id}/documents/${documentId}`, { method: "DELETE" });
};
