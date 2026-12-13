import { NextRequest, NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { agreementCreateSchema, agreementListQuerySchema } from "@/lib/validation";
import { createAgreement, listAgreements } from "@/lib/services/agreements";

export async function GET(request: NextRequest) {
  try {
    const query = agreementListQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    );
    return NextResponse.json(await listAgreements(query));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await parseJsonBody(request);
    const input = agreementCreateSchema.parse(body);
    return NextResponse.json(await createAgreement(input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
