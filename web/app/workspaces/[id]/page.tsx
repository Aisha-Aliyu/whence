import type { Metadata } from "next";
import Link from "next/link";
import { Ask } from "@/components/ask";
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
        <p>
          Answers come only from this workspace&apos;s documents, and none is ready yet.{" "}
          <Link href={`/workspaces/${workspace.id}/documents`}>Add a document</Link> to start asking.
        </p>
      ) : (
        <Ask workspace={workspace.id} documents={ready} />
      )}
    </WorkspaceFrame>
  );
}
