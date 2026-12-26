import { ofetch, FetchError, type FetchOptions } from "ofetch";

/**
 * Shared HTTP client for the Express backend.
 *
 * What the backend sends:
 *   success -> { success, statusCode, message, data }
 *   error   -> { error: { code, message, fields, requestId } }   (error handler)
 *           or { success: false, message, errors: [{ field, message }] } (auth middleware)
 * Both error shapes are understood below.
 */
// Same-origin "/api/v1" in production (see next.config.ts rewrites),
// or the full backend URL while developing.
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

const api = ofetch.create({
  baseURL: API_BASE_URL,
  // Send the session cookie to the API.
  credentials: "include",
  headers: { Accept: "application/json" },
});

type ErrorBody = {
  message?: string;
  errors?: unknown;
  error?: {
    code?: string;
    message?: string;
    fields?: unknown;
    requestId?: string;
  };
};

/** Field errors keyed by input name, e.g. { email: "Enter a valid email." } */
export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  status?: number;
  code?: string;
  requestId?: string;
  fields: FieldErrors;

  constructor(
    message: string,
    init: { status?: number; code?: string; requestId?: string; fields?: FieldErrors } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.requestId = init.requestId;
    this.fields = init.fields ?? {};
  }
}

/**
 * Accepts { email: "msg" }, { email: ["msg", ...] } (the backend's zod errors),
 * [{ path: "email", message: "msg" }] or [{ field: "email", message: "msg" }].
 */
function normalizeFields(fields: unknown): FieldErrors {
  const out: FieldErrors = {};
  if (Array.isArray(fields)) {
    for (const item of fields) {
      if (item && typeof item === "object" && "message" in item) {
        const { path, field, message } = item as {
          path?: string | string[];
          field?: string;
          message: string;
        };
        const key = Array.isArray(path) ? path.join(".") : (path ?? field ?? "form");
        out[key] = message;
      }
    }
  } else if (fields && typeof fields === "object") {
    for (const [key, value] of Object.entries(fields)) {
      if (typeof value === "string") out[key] = value;
      else if (Array.isArray(value) && typeof value[0] === "string") out[key] = value[0];
    }
  }
  return out;
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (error instanceof FetchError) {
    const body = error.data as ErrorBody | undefined;
    if (error.status === undefined) {
      return new ApiError("Cannot reach the server. Check your connection and try again.");
    }
    return new ApiError(body?.error?.message ?? body?.message ?? "Something went wrong. Try again.", {
      status: error.status,
      code: body?.error?.code,
      requestId: body?.error?.requestId,
      fields: normalizeFields(body?.error?.fields ?? body?.errors),
    });
  }

  return new ApiError(error instanceof Error ? error.message : "Something went wrong.");
}

/**
 * Token refresh. The access token is short-lived. When a request answers 401, we ask the backend for a new
 * one ONCE (the refresh token travels in its HttpOnly cookie) and repeat the request. If several requests
 * fail together they share the same refresh call. If the refresh fails, the original 401 is thrown and the
 * screens send the person to sign in, exactly as before.
 *
 * ASSUMED backend route: POST /auth/refresh-token  (no body, reads the refreshToken cookie, sets new cookies).
 * Change REFRESH_PATH below if your backend names it differently.
 */
export const REFRESH_PATH = "/auth/refresh-token";

// Sign-in style routes answer 401 for "wrong password" etc., so a refresh would make no sense for them.
const NO_REFRESH = ["/auth/login", "/auth/register", "/auth/verify-email", "/auth/google", "/auth/forgot-password", "/auth/reset-password", REFRESH_PATH];

let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  refreshing ??= api(REFRESH_PATH, { method: "POST" })
    .then(() => true)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function call<R>(path: string, options?: FetchOptions<"json">): Promise<R> {
  try {
    return await api<R>(path, options);
  } catch (error) {
    const status = error instanceof FetchError ? error.status : undefined;
    if (status !== 401 || NO_REFRESH.some((p) => path.startsWith(p))) throw error;
    if (!(await refreshSession())) throw error;
    // A 401 means the first attempt was not processed, so repeating it (even a POST) cannot do the work twice.
    return api<R>(path, options);
  }
}

/** Calls the API, unwraps `{ data }` and throws an ApiError on failure. */
export async function request<T = void>(
  path: string,
  options?: FetchOptions<"json">,
): Promise<T> {
  try {
    const res = await call<{ data: T } | undefined>(path, options);
    return res?.data as T;
  } catch (error) {
    throw toApiError(error);
  }
}

export type PageMeta = { page: number; limit: number; total: number; totalPages: number };

/** Like request(), for list routes that answer { data: [...], meta: { page, limit, total, totalPages } }. */
export async function requestPage<T>(
  path: string,
  options?: FetchOptions<"json">,
): Promise<{ data: T[]; meta: PageMeta }> {
  try {
    const res = await call<{ data: T[]; meta: PageMeta }>(path, options);
    return { data: res.data, meta: res.meta };
  } catch (error) {
    throw toApiError(error);
  }
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}