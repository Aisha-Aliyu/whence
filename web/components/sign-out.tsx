"use client";

import { useFormStatus } from "react-dom";
import { Icon } from "./icon";

/** Sign out, with feedback while it runs and no second submit. */
export function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="button" aria-disabled={pending} disabled={pending}>
      <Icon name="logout" />
      {pending ? "Signing out..." : "Sign out"}
    </button>
  );
}
