import type { Metadata } from "next";
import { Icon, Message } from "@/components/chrome";
import { DeleteForm, UploadForm } from "@/components/forms";
import { Refresh } from "@/components/refresh";
import { type DocumentRow, listDocuments, signedIn } from "@/lib/api";
import { readFlash } from "@/lib/flash";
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
  return (
    <span className="status">
      <Icon name="clock" />
      Processing
    </span>
  );
}

function details(document: DocumentRow): string {
  const size = `${Math.max(1, Math.round(document.size_bytes / 1000))} KB`;
  const pages = document.pages ? `, ${document.pages} pages` : "";
  const passages = document.passages === 1 ? "1 passage" : `${document.passages} passages`;
  return `${KINDS[document.kind]}, ${size}${pages}, ${passages}`;
}

export default async function DocumentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const workspace = await loadWorkspace((await params).id);
  const [documents, flash] = await Promise.all([signedIn(listDocuments(workspace.id)), readFlash()]);
  const canEdit = workspace.role !== "member";
  const processing = documents.some((document) => document.status === "processing");
  return (
    <WorkspaceFrame workspace={workspace} current="documents">
      <Message notice={flash} />
      {processing && <Refresh />}
      {canEdit ? (
        <UploadForm action={uploadDocument} workspace={workspace.id} />
      ) : (
        <p className="muted">Only owners and admins can add or delete documents.</p>
      )}
      <div className="section-head">
        <h2>Documents</h2>
        <span className="muted">{documents.length === 1 ? "1 file" : `${documents.length} files`}</span>
      </div>
      {documents.length === 0 ? (
        <p className="empty-list">No documents yet. Answers come only from documents added here.</p>
      ) : (
        <ul className="docs">
          {documents.map((document) => (
            <li key={document.id} className="doc">
              <span className="tile">
                <Icon name="document" />
              </span>
              <div>
                <h3>{document.name}</h3>
                <p className="doc-meta">
                  <span>{details(document)}</span>
                  <Status status={document.status} />
                </p>
              </div>
              {canEdit && (
                <div className="doc-actions">
                  <DeleteForm
                    action={deleteDocument}
                    fields={{ workspace: workspace.id, document: document.id }}
                    label={`Delete ${document.name}`}
                    what={document.name}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {workspace.role === "owner" && (
        <section className="danger-zone" aria-labelledby="danger">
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
