import type { Metadata } from "next";
import Link from "next/link";
import { Ask } from "@/components/ask";
import { Mark } from "@/components/icon";
import { listDocuments, signedIn } from "@/lib/api";
import { loadWorkspace, WorkspaceFrame } from "./workspace";

export const metadata: Metadata = { title: "Ask" };

export default async function AskPage({ params }: { params: Promise<{ id: string }> }) {
  const workspace = await loadWorkspace((await params).id);
  const documents = await signedIn(listDocuments(workspace.id));
  const ready = documents.filter((document) => document.status === "ready").length;
  return (
    <WorkspaceFrame workspace={workspace} current="ask">
      {ready === 0 ? (
        <div className="welcome">
          <Mark size={40} />
          <h2>Add a document to start asking</h2>
          <p>Answers come only from this workspace&apos;s documents, and none is ready yet.</p>
          <Link href={`/workspaces/${workspace.id}/documents`} className="button primary">
            Add a document
          </Link>
        </div>
      ) : (
        <Ask workspace={workspace.id} name={workspace.name} documents={ready} />
      )}
    </WorkspaceFrame>
  );
}
