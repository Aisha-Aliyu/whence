"use client";

import { useEffect } from "react";

/** Starts waking the API while a visitor reads this page. Renders nothing. */
export function WakeServer(): null {
  useEffect(() => {
    fetch("/api/wake", { cache: "no-store", signal: AbortSignal.timeout(90_000) }).catch(() => {
      // Nothing to do: the next page waits for the API with a note instead.
    });
  }, []);
  return null;
}
