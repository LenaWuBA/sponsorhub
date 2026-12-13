import { NextRequest, NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { fulfillmentCreateSchema, fulfillmentListQuerySchema } from "@/lib/validation";
import { createFulfillment, listFulfillments } from "@/lib/services/fulfillments";

export async function GET(request: NextRequest) {
  try {
    const query = fulfillmentListQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    );
    return NextResponse.json(await listFulfillments(query));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await parseJsonBody(request);
    const input = fulfillmentCreateSchema.parse(body);
    return NextResponse.json(await createFulfillment(input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
