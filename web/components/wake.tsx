"use client";

import { useEffect } from "react";

/** Starts waking the API while a visitor reads this page. Renders nothing. */
export function WakeServer(): null {
  useEffect(() => {
    fetch("/api/wake", { cache: "no-store" }).catch(() => {
      // Nothing to do: the next page waits for the API with a note instead.
    });
  }, []);
  return null;
}
