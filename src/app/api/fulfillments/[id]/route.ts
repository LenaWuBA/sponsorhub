import { NextRequest, NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { fulfillmentUpdateSchema } from "@/lib/validation";
import {
  deleteFulfillment,
  getFulfillmentDetail,
  updateFulfillment,
} from "@/lib/services/fulfillments";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    return NextResponse.json(await getFulfillmentDetail(id));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await parseJsonBody(request);
    const input = fulfillmentUpdateSchema.parse(body);
    return NextResponse.json(await updateFulfillment(id, input));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    return NextResponse.json(await deleteFulfillment(id));
  } catch (error) {
    return handleApiError(error);
  }
}
