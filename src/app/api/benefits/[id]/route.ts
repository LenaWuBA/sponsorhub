import { NextRequest, NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { benefitUpdateSchema } from "@/lib/validation";
import { deleteBenefit, getBenefitDetail, updateBenefit } from "@/lib/services/benefits";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    return NextResponse.json(await getBenefitDetail(id));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await parseJsonBody(request);
    const input = benefitUpdateSchema.parse(body);
    return NextResponse.json(await updateBenefit(id, input));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    return NextResponse.json(await deleteBenefit(id));
  } catch (error) {
    return handleApiError(error);
  }
}
