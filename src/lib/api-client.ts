import type { ApiErrorCode } from "@/lib/api/api-error";
import type { ApiBody } from "@/lib/api/api-response";
import type { ActionResult } from "@/lib/actions/action-result";

// fetch for our own /api routes, from Client Components. On TOKEN_EXPIRED it refreshes the
// session once and retries, so callers never deal with expired access tokens.

export class ApiClientError extends Error {
  readonly statusCode: number;
  readonly code: ApiErrorCode;

  constructor(statusCode: number, code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

let pendingRefresh: Promise<boolean> | null = null;

// one refresh at a time, however many requests hit TOKEN_EXPIRED together
function refreshSession(): Promise<boolean> {
  pendingRefresh ??= fetch("/api/auth/refresh", { method: "POST" })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
}

async function readErrorCode(response: Response): Promise<ApiErrorCode | null> {
  try {
    const body = (await response.clone().json()) as ApiBody<unknown>;
    return body.success ? null : body.code;
  } catch {
    return null;
  }
}

// fetch that refreshes the session once on TOKEN_EXPIRED and sends the request again.
// Also used by the chat stream (useChat's transport), whose body is a string and can be resent.
export const fetchWithSessionRefresh: typeof fetch = async (input, init) => {
  let response = await fetch(input, init);

  if (response.status === 401 && (await readErrorCode(response)) === "TOKEN_EXPIRED") {
    await refreshSession();
    // retry even when this refresh lost a race with another tab: that tab's cookies are fresh
    response = await fetch(input, init);
  }

  return response;
};

// Returns the response's `data`; throws ApiClientError with the server's code and message.
export async function apiFetch<TData>(path: string, init?: RequestInit): Promise<TData> {
  const response = await fetchWithSessionRefresh(path, init);

  let body: ApiBody<TData>;
  try {
    body = (await response.json()) as ApiBody<TData>;
  } catch {
    throw new ApiClientError(response.status, "INTERNAL_SERVER_ERROR", "Unexpected response");
  }

  if (!body.success) throw new ApiClientError(response.status, body.code, body.message);
  return body.data;
}

// apiFetch for Server Actions: same refresh-and-retry, same ApiClientError.
// runAction(listConversationsAction, { isArchived: false })
export async function runAction<TArgs extends unknown[], TData>(
  action: (...args: TArgs) => Promise<ActionResult<TData>>,
  ...args: TArgs
): Promise<TData> {
  let result = await action(...args);

  if (!result.success && result.code === "TOKEN_EXPIRED") {
    await refreshSession();
    result = await action(...args);
  }

  if (!result.success) throw new ApiClientError(result.statusCode, result.code, result.message);
  return result.data;
}
