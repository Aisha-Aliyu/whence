"use client";

import Link from "next/link";
import { Message } from "@/components/chrome";

/** Shown when a page fails to load. It never shows the error's details. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="page reading">
      <h1>Something went wrong</h1>
      <Message error="This page could not load. Whence may be waking up, which takes a moment on its free host." />
      <div className="actions">
        <button type="button" className="button primary" onClick={reset}>
          Try again
        </button>
        <Link href="/">Home page</Link>
      </div>
    </main>
  );
}
