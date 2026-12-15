import "server-only";

import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";

import { ApiError } from "@/lib/api/api-error";
import { errorBody, successBody } from "@/lib/api/api-response";

import type { ActionResult } from "./action-result";

// The Server Action twin of apiHandler. Next.js hides a thrown error's message in production,
// so expected failures come back as a value, in the same shape as our API's JSON bodies.
export function actionHandler<TArgs extends unknown[], TData>(
  action: (...args: TArgs) => Promise<TData>,
) {
  return async (...args: TArgs): Promise<ActionResult<TData>> => {
    try {
      return successBody(await action(...args));
    } catch (error) {
      // redirect() and notFound() must reach Next.js
      unstable_rethrow(error);
      return toErrorResult(error);
    }
  };
}

function toErrorResult(error: unknown): ActionResult<never> {
  if (error instanceof ApiError) {
    return { ...errorBody(error.code, error.message, error.errors), statusCode: error.statusCode };
  }

  if (error instanceof ZodError) {
    const fieldErrors = error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return { ...errorBody("VALIDATION_FAILED", "Validation failed", fieldErrors), statusCode: 400 };
  }

  console.error("Unhandled action error", error);
  return { ...errorBody("INTERNAL_SERVER_ERROR", "Internal Server Error"), statusCode: 500 };
}
