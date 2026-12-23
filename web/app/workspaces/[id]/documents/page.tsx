import type { Metadata } from "next";
import { Icon, Message } from "@/components/chrome";
import { DeleteForm, UploadForm } from "@/components/forms";
import { Refresh } from "@/components/refresh";
import { type DocumentRow, listDocuments, signedIn } from "@/lib/api";
import { deleteDocument, deleteWorkspace, uploadDocument } from "../../actions";
import { loadWorkspace, WorkspaceFrame } from "../workspace";

export const metadata: Metadata = { title: "Documents" };

const KINDS = { pdf: "PDF", markdown: "Markdown", text: "Text" };

function Status({ status }: { status: DocumentRow["status"] }) {
  if (status === "ready") {
    return (
      <span className="status ready">
        <Icon name="check" />
        Ready
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="status failed">
        <Icon name="alert" />
        Failed. Delete it and upload it again.
      </span>
    );
  }
  return <span className="status">Processing</span>;
}

function details(document: DocumentRow): string {
  const size = `${Math.max(1, Math.round(document.size_bytes / 1000))} KB`;
  const pages = document.pages ? `, ${document.pages} pages` : "";
  return `${KINDS[document.kind]}, ${size}${pages}, ${document.passages} passages`;
}

export default async function DocumentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; deleted?: string }>;
}) {
  const workspace = await loadWorkspace((await params).id);
  const [documents, { created, deleted }] = await Promise.all([
    signedIn(listDocuments(workspace.id)),
    searchParams,
  ]);
  const canEdit = workspace.role !== "member";
  const processing = documents.some((document) => document.status === "processing");
  return (
    <WorkspaceFrame workspace={workspace} current="documents">
      {created && <Message notice="Workspace created. Add its first document." />}
      {deleted && <Message notice="Document deleted. Answers no longer use it." />}
      {processing && <Refresh />}
      {documents.length === 0 ? (
        <p>No documents yet. Answers come only from documents added here.</p>
      ) : (
        <ul className="list">
          {documents.map((document) => (
            <li key={document.id}>
              <div>
                <h3>{document.name}</h3>
                <p className="details">{details(document)}</p>
                <Status status={document.status} />
              </div>
              {canEdit && (
                <DeleteForm
                  action={deleteDocument}
                  fields={{ workspace: workspace.id, document: document.id }}
                  label={`Delete ${document.name}`}
                  what={document.name}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit ? (
        <UploadForm action={uploadDocument} workspace={workspace.id} />
      ) : (
        <p className="muted">Only owners and admins can add or delete documents.</p>
      )}
      {workspace.role === "owner" && (
        <section aria-labelledby="danger">
          <h2 id="danger">Delete this workspace</h2>
          <p>This deletes every document in it. It cannot be undone.</p>
          <DeleteForm
            action={deleteWorkspace}
            fields={{ workspace: workspace.id }}
            label={`Delete the workspace ${workspace.name}`}
            what={`${workspace.name} and all its documents`}
          />
        </section>
      )}
    </WorkspaceFrame>
  );
}
