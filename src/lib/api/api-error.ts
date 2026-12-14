// Throw this for every expected failure; apiHandler turns it into the JSON error response.
// The message goes to the client, so never put internal details in it.

// Lets the client react to a failure without parsing the message.
export type ApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_FAILED"
  | "UNAUTHORIZED"
  | "TOKEN_EXPIRED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "TOO_MANY_REQUESTS"
  | "INTERNAL_SERVER_ERROR";

export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: ApiErrorCode;
  readonly errors: unknown[];

  constructor(statusCode: number, code: ApiErrorCode, message: string, errors: unknown[] = []) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }

  static badRequest(message = "Bad request", errors: unknown[] = []) {
    return new ApiError(400, "BAD_REQUEST", message, errors);
  }

  static unauthorized(message = "Unauthorized") {
    return new ApiError(401, "UNAUTHORIZED", message);
  }

  // the client refreshes and retries on this one
  static tokenExpired(message = "Token expired") {
    return new ApiError(401, "TOKEN_EXPIRED", message);
  }

  static forbidden(message = "Forbidden") {
    return new ApiError(403, "FORBIDDEN", message);
  }

  static notFound(message = "Not found") {
    return new ApiError(404, "NOT_FOUND", message);
  }

  static conflict(message = "Conflict") {
    return new ApiError(409, "CONFLICT", message);
  }

  static tooManyRequests(message = "Too many requests, try again later") {
    return new ApiError(429, "TOO_MANY_REQUESTS", message);
  }
}
