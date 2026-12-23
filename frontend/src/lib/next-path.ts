/**
 * "Send me back where I was" after signing in. The address carries ?next=/some/path.
 * Only paths on this site are accepted, so a link cannot send someone to another site.
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
}

/** Reads ?next= from the current address. Browser only (call it inside an event or effect). */
export function currentNextPath(): string | null {
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}

/** "/sign-up" plus ?next=... when there is somewhere to return to. */
export function withNext(path: string, next: string | null | undefined): string {
  const safe = safeNextPath(next);
  return safe ? `${path}?next=${encodeURIComponent(safe)}` : path;
}