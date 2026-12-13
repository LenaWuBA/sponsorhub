"use client";

/**
 * Browser-side REST client. All browser mutations go through the REST API
 * (React UI -> REST API -> validation/business logic -> Prisma -> PostgreSQL).
 * Error responses use the API's { error: { message, fieldErrors? } } shape.
 */

export class ClientApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options?: { method?: string; body?: unknown; signal?: AbortSignal }
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: options?.method ?? "GET",
      headers: options?.body ? { "Content-Type": "application/json" } : undefined,
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      signal: options?.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ClientApiError(0, "Cannot reach the server. Check your connection and try again.");
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let fieldErrors: Record<string, string> | undefined;
    try {
      const data = await response.json();
      if (data?.error?.message) message = data.error.message;
      fieldErrors = data?.error?.fieldErrors;
    } catch {
      // keep default message
    }
    throw new ClientApiError(response.status, message, fieldErrors);
  }

  return (await response.json()) as T;
}
