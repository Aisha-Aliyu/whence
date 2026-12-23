"use client";

import { useFormStatus } from "react-dom";

/** Sign out, with feedback while it runs and no second submit. */
export function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="quiet" aria-disabled={pending} disabled={pending}>
      {pending ? "Signing out..." : "Sign out"}
    </button>
  );
}
