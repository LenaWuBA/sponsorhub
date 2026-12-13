import { NextRequest, NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { benefitCreateSchema } from "@/lib/validation";
import { createBenefit, listBenefits } from "@/lib/services/benefits";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    return NextResponse.json(await listBenefits(id));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await parseJsonBody(request);
    const input = benefitCreateSchema.parse(body);
    return NextResponse.json(await createBenefit(id, input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
