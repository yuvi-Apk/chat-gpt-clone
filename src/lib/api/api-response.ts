import type { ApiErrorCode } from "./api-error";

// Shape of every JSON response from src/app/api. Shared with the client (src/lib/api-client.ts).

export type ApiSuccessBody<TData> = {
  success: true;
  message: string;
  data: TData;
};

export type ApiErrorBody = {
  success: false;
  code: ApiErrorCode;
  message: string;
  errors: unknown[];
  data: null;
};

export type ApiBody<TData> = ApiSuccessBody<TData> | ApiErrorBody;

export function successBody<TData>(data: TData, message = "OK"): ApiSuccessBody<TData> {
  return { success: true, message, data };
}

export function errorBody(code: ApiErrorCode, message: string, errors: unknown[] = []): ApiErrorBody {
  return { success: false, code, message, errors, data: null };
}
