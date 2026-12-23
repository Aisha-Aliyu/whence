import { cookies } from "next/headers";

/*
 * One-time confirmations after a redirect. An action stores a short code in a
 * cookie that lives for 10 seconds, and the next page shows its message. Only
 * these codes exist, so no link can make a page claim something happened.
 */

const MESSAGES = {
  "workspace-created": "Workspace created. Add its first document.",
  "workspace-deleted": "Workspace deleted, with its documents.",
  "document-deleted": "Document deleted. Answers no longer use it.",
};

export type Flash = keyof typeof MESSAGES;

export async function setFlash(code: Flash): Promise<void> {
  (await cookies()).set("flash", code, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 10,
  });
}

export async function readFlash(): Promise<string | undefined> {
  const code = (await cookies()).get("flash")?.value;
  return code && code in MESSAGES ? MESSAGES[code as Flash] : undefined;
}
