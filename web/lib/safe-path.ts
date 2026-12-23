/**
 * A redirect target on this site, or the fallback. Only paths like "/workspaces"
 * pass: never a full URL, never "//host" or "/\host", which browsers treat as
 * another site, and never control characters, which browsers strip so that
 * "/\t/host" turns into "//host".
 */
export function safePath(target: unknown, fallback = "/workspaces"): string {
  if (typeof target !== "string" || !target.startsWith("/")) return fallback;
  if (target.startsWith("//") || target.startsWith("/\\")) return fallback;
  for (const char of target) {
    const code = char.charCodeAt(0);
    if (code < 0x20 || code === 0x7f) return fallback;
  }
  return target;
}
