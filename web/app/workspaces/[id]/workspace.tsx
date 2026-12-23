import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AppHeader } from "@/components/chrome";
import { ApiError, getWorkspace, signedIn, type Workspace } from "@/lib/api";
import { Id } from "@/lib/schemas";

/** Loads a workspace the user belongs to. Anyone else gets the 404 page. */
export async function loadWorkspace(id: string): Promise<Workspace> {
  if (!Id.safeParse(id).success) notFound();
  try {
    return await signedIn(getWorkspace(id));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export function WorkspaceFrame({
  workspace,
  current,
  children,
}: {
  workspace: Workspace;
  current: "ask" | "documents";
  children: ReactNode;
}) {
  const base = `/workspaces/${workspace.id}`;
  return (
    <>
      <AppHeader />
      <main id="main" className="page">
        <h1>{workspace.name}</h1>
        <nav className="tabs" aria-label="Workspace">
          <Link href={base} aria-current={current === "ask" ? "page" : undefined}>
            Ask
          </Link>
          <Link href={`${base}/documents`} aria-current={current === "documents" ? "page" : undefined}>
            Documents
          </Link>
        </nav>
        {children}
      </main>
    </>
  );
}
