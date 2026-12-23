"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/auth/actions";
import * as api from "@/lib/api";
import { setFlash } from "@/lib/flash";
import { tooOften } from "@/lib/limits";
import { Id, MAX_UPLOAD_BYTES, UPLOAD_TYPES, WorkspaceName } from "@/lib/schemas";

/*
 * Every action checks its input here, then calls the API, which checks the
 * user's membership and role again. Success either redirects to a page that
 * says what happened or returns a notice; failure returns a message. Pages a
 * change affects are revalidated first, so Back never shows stale lists.
 */

export async function createWorkspace(_: FormState, form: FormData): Promise<FormState> {
  const limited = await tooOften("form");
  if (limited) return { error: limited };
  const parsed = WorkspaceName.safeParse({ name: form.get("name") });
  if (!parsed.success) return { error: "Give the workspace a name of up to 100 characters." };
  let id: string;
  try {
    id = (await api.createWorkspace(parsed.data.name)).id;
  } catch (error) {
    return { error: api.messageFor(error) };
  }
  revalidatePath("/workspaces", "layout");
  await setFlash("workspace-created");
  redirect(`/workspaces/${id}/documents`);
}

export async function deleteWorkspace(_: FormState, form: FormData): Promise<FormState> {
  const limited = await tooOften("form");
  if (limited) return { error: limited };
  const id = Id.safeParse(form.get("workspace"));
  if (!id.success) return { error: "That workspace does not exist." };
  try {
    await api.deleteWorkspace(id.data);
  } catch (error) {
    return { error: api.messageFor(error) };
  }
  revalidatePath("/workspaces", "layout");
  await setFlash("workspace-deleted");
  redirect("/workspaces");
}

export async function uploadDocument(_: FormState, form: FormData): Promise<FormState> {
  const limited = await tooOften("form");
  if (limited) return { error: limited };
  const id = Id.safeParse(form.get("workspace"));
  const file = form.get("file");
  if (!id.success) return { error: "That workspace does not exist." };
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file to upload." };
  if (!UPLOAD_TYPES.test(file.name)) return { error: "Upload a PDF, Markdown or text file." };
  if (file.size > MAX_UPLOAD_BYTES) return { error: "Files can be up to 4 MB." };
  let document: api.DocumentRow;
  try {
    document = await api.uploadDocument(id.data, file.name, await file.arrayBuffer());
  } catch (error) {
    return { error: api.messageFor(error) };
  }
  revalidatePath(`/workspaces/${id.data}`, "layout");
  // The same file again returns the document that is already here.
  if (document.status === "failed") {
    return { error: `${document.name} is already here and failed to process. Delete it, then upload it again.` };
  }
  if (document.status === "ready") return { notice: `${document.name} is already in this workspace.` };
  return { notice: `${document.name} is uploaded. It can be searched once its status says Ready.` };
}

export async function deleteDocument(_: FormState, form: FormData): Promise<FormState> {
  const limited = await tooOften("form");
  if (limited) return { error: limited };
  const id = Id.safeParse(form.get("workspace"));
  const document = Id.safeParse(form.get("document"));
  if (!id.success || !document.success) return { error: "That document does not exist." };
  try {
    await api.deleteDocument(id.data, document.data);
  } catch (error) {
    return { error: api.messageFor(error) };
  }
  revalidatePath(`/workspaces/${id.data}`, "layout");
  await setFlash("document-deleted");
  redirect(`/workspaces/${id.data}/documents`);
}
