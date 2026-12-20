import { env, getAuthBaseUrl } from "@/lib/env";

export interface ApiErrorItem {
  path?: string;
  message?: string;
  code?: string;
  [key: string]: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors: ApiErrorItem[];

  constructor(status: number, code: string, message: string, errors: ApiErrorItem[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }

  /** True when the account must change its temporary password before business APIs work. */
  get passwordChangeRequired(): boolean {
    return (
      this.status === 403 &&
      this.errors.some((item) => (item as { reason?: string }).reason === "PASSWORD_CHANGE_REQUIRED")
    );
  }
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return error.message || fallback;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getFieldErrors(error: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (error instanceof ApiError) {
    for (const item of error.errors) {
      if (typeof item.path === "string" && typeof item.message === "string") {
        if (!(item.path in result)) result[item.path] = item.message;
      }
    }
  }
  return result;
}

function decodeJwtExpiry(token: string): number {
  try {
    const part = token.split(".")[1];
    if (!part) return Date.now() + 60_000;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const json = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof json.exp === "number") return json.exp * 1000;
  } catch {
    // ignore malformed payload
  }
  return Date.now() + 60_000;
}

let tokenCache: { token: string; expiresAt: number } | null = null;
let tokenPromise: Promise<string | null> | null = null;

export function clearAccessTokenCache(): void {
  tokenCache = null;
  tokenPromise = null;
}

/**
 * Obtains the short-lived Better Auth JWT from the session-backed endpoint
 * (`GET /api/auth/token`, same-origin proxied). The token is held in memory only.
 */
export async function getAccessToken(forceRefresh = false): Promise<string | null> {
  if (!forceRefresh && tokenCache && tokenCache.expiresAt - 30_000 > Date.now()) {
    return tokenCache.token;
  }
  if (tokenPromise && !forceRefresh) return tokenPromise;

  const run = (async () => {
    try {
      const res = await fetch(`${getAuthBaseUrl()}/api/auth/token`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) {
        tokenCache = null;
        return null;
      }
      const json = (await res.json()) as { token?: unknown };
      if (typeof json.token !== "string" || json.token.length === 0) {
        tokenCache = null;
        return null;
      }
      tokenCache = { token: json.token, expiresAt: decodeJwtExpiry(json.token) };
      return json.token;
    } catch {
      tokenCache = null;
      return null;
    }
  })();

  tokenPromise = run;
  try {
    return await run;
  } finally {
    if (tokenPromise === run) tokenPromise = null;
  }
}

export type QueryValue = string | number | boolean | null | undefined;

export function toQueryString(query?: Record<string, QueryValue>): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const str = params.toString();
  return str ? `?${str}` : "";
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const base = env.apiBaseUrl.replace(/\/$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}${toQueryString(query)}`;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Attach `Authorization: Bearer <jwt>` (default true). */
  auth?: boolean;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, auth = true, headers = {}, signal } = options;

  const doFetch = async (token: string | null): Promise<Response> => {
    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
    const finalHeaders: Record<string, string> = {
      Accept: "application/json",
      ...headers,
    };
    if (!isFormData && body !== undefined) finalHeaders["Content-Type"] = "application/json";
    if (auth && token) finalHeaders.Authorization = `Bearer ${token}`;

    return fetch(buildUrl(path, query), {
      method,
      credentials: "include",
      headers: finalHeaders,
      body: body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
      signal,
      cache: "no-store",
    });
  };

  let token = auth ? await getAccessToken() : null;
  let response: Response;
  try {
    response = await doFetch(token);
    if (response.status === 401 && auth) {
      clearAccessTokenCache();
      token = await getAccessToken(true);
      if (token) response = await doFetch(token);
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "NETWORK_ERROR", "Unable to reach the server. Check your connection and try again.");
  }

  let payload: unknown = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    payload = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => "");
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
  }

  const record = (payload && typeof payload === "object" ? payload : null) as Record<string, unknown> | null;

  if (!response.ok || (record && record.success === false)) {
    const code = typeof record?.code === "string" ? record.code : `HTTP_${response.status}`;
    const message =
      typeof record?.message === "string"
        ? record.message
        : response.status === 429
          ? "Too many requests. Please slow down and try again shortly."
          : `Request failed (${response.status})`;
    const errors = Array.isArray(record?.errors) ? (record.errors as ApiErrorItem[]) : [];
    throw new ApiError(response.status, code, message, errors);
  }

  if (record && "data" in record) return record.data as T;
  return payload as T;
}

function parsePayloadText(text: string): Record<string, unknown> | null {
  if (!text) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function errorFromRecord(status: number, record: Record<string, unknown> | null): ApiError {
  const code = typeof record?.code === "string" ? record.code : `HTTP_${status}`;
  const message =
    typeof record?.message === "string"
      ? record.message
      : status === 429
        ? "Too many requests. Please slow down and try again shortly."
        : `Request failed (${status})`;
  const errors = Array.isArray(record?.errors) ? (record.errors as ApiErrorItem[]) : [];
  return new ApiError(status, code, message, errors);
}

/**
 * Multipart upload with real browser upload-progress events (XHR). Falls back
 * to `apiRequest` when XMLHttpRequest is unavailable. Uses the same in-memory
 * Bearer JWT and single 401 refresh-retry as every other API request.
 */
export function uploadFormData<T>(
  path: string,
  form: FormData,
  options: { onProgress?: (percent: number) => void } = {},
): Promise<T> {
  if (typeof XMLHttpRequest === "undefined") {
    return apiRequest<T>(path, { method: "POST", body: form });
  }
  const { onProgress } = options;
  return new Promise<T>((resolve, reject) => {
    const attempt = async (forceRefresh: boolean, retried: boolean): Promise<void> => {
      const token = await getAccessToken(forceRefresh);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", buildUrl(path), true);
      xhr.withCredentials = true;
      xhr.setRequestHeader("Accept", "application/json");
      if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress?.(Math.min(100, Math.round((event.loaded / event.total) * 100)));
        }
      };
      xhr.onload = () => {
        if (xhr.status === 401 && !retried) {
          clearAccessTokenCache();
          void attempt(true, true).catch(reject);
          return;
        }
        const record = parsePayloadText(xhr.responseText);
        if (xhr.status < 200 || xhr.status >= 300 || record?.success === false) {
          reject(errorFromRecord(xhr.status, record));
          return;
        }
        if (record && "data" in record) resolve(record.data as T);
        else resolve(record as T);
      };
      xhr.onerror = () =>
        reject(new ApiError(0, "NETWORK_ERROR", "Unable to reach the server. Check your connection and try again."));
      xhr.onabort = () => reject(new ApiError(0, "UPLOAD_ABORTED", "Upload was cancelled. Please try again."));
      xhr.send(form);
    };
    attempt(false, false).catch(reject);
  });
}
