import "server-only";

import { unstable_rethrow } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";

import { ApiError } from "./api-error";
import { errorBody } from "./api-response";

type RouteContext<TParams> = { params: Promise<TParams> };

type RouteHandler<TParams> = (
  request: NextRequest,
  context: RouteContext<TParams>,
) => Promise<Response>;

// Wraps a route handler so every thrown error leaves as the same JSON error body.
// The client only ever sees a safe, fixed message; the real error goes to the server log.
export function apiHandler<TParams = Record<string, string>>(handler: RouteHandler<TParams>) {
  return async (request: NextRequest, context: RouteContext<TParams>) => {
    try {
      return await handler(request, context);
    } catch (error) {
      // Next.js signals (redirect, notFound, "this route is dynamic") must reach Next.js
      unstable_rethrow(error);
      return toErrorResponse(error);
    }
  };
}

export function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(errorBody(error.code, error.message, error.errors), {
      status: error.statusCode,
    });
  }

  if (error instanceof ZodError) {
    const fieldErrors = error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return NextResponse.json(errorBody("VALIDATION_FAILED", "Validation failed", fieldErrors), {
      status: 400,
    });
  }

  console.error("Unhandled API error", error);
  return NextResponse.json(errorBody("INTERNAL_SERVER_ERROR", "Internal Server Error"), {
    status: 500,
  });
}
