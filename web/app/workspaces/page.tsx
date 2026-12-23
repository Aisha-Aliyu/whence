import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader, Message } from "@/components/chrome";
import { CreateWorkspaceForm } from "@/components/forms";
import { listWorkspaces, signedIn } from "@/lib/api";
import { createWorkspace } from "./actions";

export const metadata: Metadata = { title: "Workspaces" };

const ROLES = { owner: "Owner", admin: "Admin", member: "Member" };

export default async function WorkspacesPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const [workspaces, { deleted }] = await Promise.all([signedIn(listWorkspaces()), searchParams]);
  return (
    <>
      <AppHeader />
      <main id="main" className="page">
        <h1>Workspaces</h1>
        {deleted && <Message notice="Workspace deleted, with its documents." />}
        {workspaces.length === 0 ? (
          <p>A workspace holds one team&apos;s documents. Create one to start.</p>
        ) : (
          <ul className="list">
            {workspaces.map((workspace) => (
              <li key={workspace.id}>
                <Link href={`/workspaces/${workspace.id}`}>{workspace.name}</Link>
                <span className="details">{ROLES[workspace.role]}</span>
              </li>
            ))}
          </ul>
        )}
        <CreateWorkspaceForm action={createWorkspace} />
      </main>
    </>
  );
}
