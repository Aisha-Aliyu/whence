import type { Metadata } from "next";
import Link from "next/link";
import { Icon, Message } from "@/components/chrome";
import { CreateWorkspaceForm } from "@/components/forms";
import { listWorkspaces, signedIn } from "@/lib/api";
import { readFlash } from "@/lib/flash";
import { createWorkspace } from "./actions";

export const metadata: Metadata = { title: "Workspaces" };

const ROLES = { owner: "Owner", admin: "Admin", member: "Member" };

export default async function WorkspacesPage() {
  const [workspaces, flash] = await Promise.all([signedIn(listWorkspaces()), readFlash()]);
  return (
    <main id="main" className="app-page">
      <h1>Workspaces</h1>
      <p className="muted intro">
        {workspaces.length === 0
          ? "A workspace holds one team's documents, and only its members can see them. Create one to start."
          : "Each workspace holds one team's documents, and only its members can see them."}
      </p>
      <Message notice={flash} />
      {workspaces.length > 0 && (
        <ul className="cards">
          {workspaces.map((workspace) => (
            <li key={workspace.id}>
              <Link href={`/workspaces/${workspace.id}`} className="card-link">
                <span className="tile">
                  <Icon name="workspace" />
                </span>
                <strong>{workspace.name}</strong>
                <span className="muted">{ROLES[workspace.role]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <CreateWorkspaceForm action={createWorkspace} />
    </main>
  );
}
