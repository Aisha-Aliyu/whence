"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/auth/actions";
import { Message } from "./chrome";
import { Icon } from "./icon";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** The form's last result, hidden while it is busy, so an old error never sits next to a new attempt. */
function FormMessage({ state }: { state: FormState }) {
  const { pending } = useFormStatus();
  return pending ? null : <Message error={state.error} notice={state.notice} />;
}

/** A button that stays labelled while its form is busy, and says so. */
export function Submit({ children, className = "button primary" }: { children: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} aria-disabled={pending} disabled={pending}>
      {pending ? `${children}...` : children}
    </button>
  );
}

export function AuthForm({ action, mode, next }: { action: Action; mode: "sign-in" | "sign-up"; next?: string }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          minLength={8}
          maxLength={72}
          aria-describedby="password-hint"
          required
        />
        <span id="password-hint" className="hint">
          At least 8 characters.
        </span>
      </div>
      <FormMessage state={state} />
      <Submit>{mode === "sign-in" ? "Sign in" : "Create account"}</Submit>
    </form>
  );
}

export function CreateWorkspaceForm({ action }: { action: Action }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="card-form">
      <div className="field">
        <label htmlFor="name">New workspace name</label>
        <input id="name" name="name" className="input" maxLength={100} required />
      </div>
      <FormMessage state={state} />
      <Submit>Create workspace</Submit>
    </form>
  );
}

export function UploadForm({ action, workspace }: { action: Action; workspace: string }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="upload">
      <input type="hidden" name="workspace" value={workspace} />
      <div className="upload-head">
        <span className="tile">
          <Icon name="upload" />
        </span>
        <div>
          <label htmlFor="file">Add a document</label>
          <span id="file-hint" className="hint">
            PDF, Markdown or plain text, up to 4 MB.
          </span>
        </div>
      </div>
      <input
        id="file"
        name="file"
        type="file"
        className="file"
        accept=".pdf,.md,.markdown,.txt"
        aria-describedby="file-hint"
        required
      />
      <FormMessage state={state} />
      <Submit>Upload</Submit>
    </form>
  );
}

/** Delete with a second, explicit step, so a stray tap removes nothing. */
export function DeleteForm({
  action,
  fields,
  label,
  what,
}: {
  action: Action;
  fields: Record<string, string>;
  label: string;
  what: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const [asking, setAsking] = useState(false);
  return (
    <form action={formAction}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {asking ? (
        <div className="actions">
          <span>Delete {what}?</span>
          <Submit className="button danger">Delete</Submit>
          <button type="button" className="quiet" onClick={() => setAsking(false)}>
            Keep it
          </button>
        </div>
      ) : (
        <button type="button" className="button" onClick={() => setAsking(true)} aria-label={label}>
          <Icon name="trash" />
          Delete
        </button>
      )}
      <FormMessage state={state} />
    </form>
  );
}
