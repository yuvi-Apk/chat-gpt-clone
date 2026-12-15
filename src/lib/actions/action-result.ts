import type { ApiErrorBody, ApiSuccessBody } from "@/lib/api/api-response";

// What every Server Action returns. Shared with the client (runAction in src/lib/api-client.ts).
// statusCode has no HTTP meaning here; it keeps ApiClientError the same for fetch and actions.
export type ActionResult<TData> = ApiSuccessBody<TData> | (ApiErrorBody & { statusCode: number });
