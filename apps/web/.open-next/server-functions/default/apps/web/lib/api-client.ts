// Client-side API access. Runs in the browser, so it must never read secrets.
// Only NEXT_PUBLIC_API_URL is available here (inlined at build time by Next.js).

export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

// Base URL for the Express API, including the /api prefix.
// Falls back to a same-origin path so the existing Next.js routes keep working
// when the variable is not set.
export function apiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  return raw ? raw.replace(/\/+$/, "") : "/api";
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  parse: (value: unknown) => T = (v) => v as T
): Promise<T> {
  const url = `${apiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { Accept: "application/json", ...(init.headers ?? {}) },
    });
  } catch {
    throw new ApiError(0, "Could not reach the API. Check that the server is running.", null);
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const message =
      typeof body === "object" && body !== null && "message" in body && typeof (body as { message: unknown }).message === "string"
        ? (body as { message: string }).message
        : `Request failed with status ${res.status}`;
    throw new ApiError(res.status, message, body);
  }

  return parse(body);
}

export function getHealth() {
  return apiRequest<{ success: true; message: string }>("/health", { method: "GET" });
}
