// Where to send the user after sign-in or refresh. Only same-site paths are allowed, so a
// crafted ?next=https://evil.example link can't turn sign-in into an open redirect.

export type LoginError = "google_sign_in_failed" | "google_sign_in_cancelled" | "session_expired";

export const DEFAULT_NEXT_PATH = "/";

// set by proxy.ts on every page request, so server code knows where to come back to
export const CURRENT_PATH_HEADER = "x-current-path";

export function toSafeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return DEFAULT_NEXT_PATH;
  }
  return value;
}

export function buildLoginPath(nextPath: string, error?: LoginError): string {
  const searchParams = new URLSearchParams();
  if (nextPath !== DEFAULT_NEXT_PATH) searchParams.set("next", nextPath);
  if (error) searchParams.set("error", error);
  const query = searchParams.toString();
  return query ? `/login?${query}` : "/login";
}
