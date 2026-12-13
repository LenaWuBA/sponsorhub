/**
 * Consistent API responses and error handling for all route handlers.
 *
 * Status code contract:
 *  - 200 successful read/update/delete, 201 creation
 *  - 400 invalid input (including unknown relationship IDs on create)
 *  - 404 record not found
 *  - 409 business-rule or relationship conflict
 *  - 500 unexpected server error (details logged server-side only)
 *
 * Error body shape: { "error": { "message": string, "fieldErrors"?: Record<string,string> } }
 * No stack traces, database details, or credentials are ever returned.
 */

import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  static badRequest(message: string, fieldErrors?: Record<string, string>) {
    return new ApiError(400, message, fieldErrors);
  }

  static notFound(message: string) {
    return new ApiError(404, message);
  }

  static conflict(message: string, fieldErrors?: Record<string, string>) {
    return new ApiError(409, message, fieldErrors);
  }
}

/** Convert a ZodError into the fieldErrors map (first message per field). */
function zodFieldErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/** Map unexpected errors to safe responses; unexpected errors are logged, not exposed. */
export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: { message: error.message, ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}) } },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: { message: "Invalid input", fieldErrors: zodFieldErrors(error) } },
      { status: 400 }
    );
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { error: { message: "Malformed request body" } },
      { status: 400 }
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint violation (e.g. duplicate sponsor name).
    if (error.code === "P2002") {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(", ")
        : "a unique field";
      return NextResponse.json(
        { error: { message: `A record with this ${target} already exists` } },
        { status: 409 }
      );
    }
    // Foreign key restriction (restrictive deletion or bad relationship).
    if (error.code === "P2003") {
      return NextResponse.json(
        { error: { message: "This operation conflicts with related records" } },
        { status: 409 }
      );
    }
    // Record not found during update/delete.
    if (error.code === "P2025") {
      return NextResponse.json(
        { error: { message: "Record not found" } },
        { status: 404 }
      );
    }
  }

  console.error("[api] unexpected error:", error);
  return NextResponse.json(
    { error: { message: "Internal server error" } },
    { status: 500 }
  );
}

/** Parse a JSON request body; malformed bodies become 400s. */
export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw ApiError.badRequest("Malformed request body: expected valid JSON");
  }
}
