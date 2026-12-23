"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/auth/actions";
import * as api from "@/lib/api";
import { Id, MAX_UPLOAD_BYTES, UPLOAD_TYPES, WorkspaceName } from "@/lib/schemas";

/*
 * Every action checks its input here, then calls the API, which checks the
 * user's membership and role again. Success either redirects to a page that
 * says what happened or returns a notice; failure returns a message.
 */

export async function createWorkspace(_: FormState, form: FormData): Promise<FormState> {
  const parsed = WorkspaceName.safeParse({ name: form.get("name") });
  if (!parsed.success) return { error: "Give the workspace a name of up to 100 characters." };
  let id: string;
  try {
    id = (await api.createWorkspace(parsed.data.name)).id;
  } catch (error) {
    return { error: api.messageFor(error) };
  }
  redirect(`/workspaces/${id}/documents?created=1`);
}

export async function deleteWorkspace(_: FormState, form: FormData): Promise<FormState> {
  const id = Id.safeParse(form.get("workspace"));
  if (!id.success) return { error: "That workspace does not exist." };
  try {
    await api.deleteWorkspace(id.data);
  } catch (error) {
    return { error: api.messageFor(error) };
  }
  redirect("/workspaces?deleted=1");
}

export async function uploadDocument(_: FormState, form: FormData): Promise<FormState> {
  const id = Id.safeParse(form.get("workspace"));
  const file = form.get("file");
  if (!id.success) return { error: "That workspace does not exist." };
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file to upload." };
  if (!UPLOAD_TYPES.test(file.name)) return { error: "Upload a PDF, Markdown or text file." };
  if (file.size > MAX_UPLOAD_BYTES) return { error: "Files can be up to 4 MB." };
  try {
    const document = await api.uploadDocument(id.data, file.name, await file.arrayBuffer());
    revalidatePath(`/workspaces/${id.data}/documents`);
    return {
      notice:
        document.status === "ready"
          ? `${document.name} is already in this workspace.`
          : `${document.name} is uploaded. It can be searched once its status says Ready.`,
    };
  } catch (error) {
    return { error: api.messageFor(error) };
  }
}

export async function deleteDocument(_: FormState, form: FormData): Promise<FormState> {
  const id = Id.safeParse(form.get("workspace"));
  const document = Id.safeParse(form.get("document"));
  if (!id.success || !document.success) return { error: "That document does not exist." };
  try {
    await api.deleteDocument(id.data, document.data);
  } catch (error) {
    return { error: api.messageFor(error) };
  }
  redirect(`/workspaces/${id.data}/documents?deleted=1`);
}
