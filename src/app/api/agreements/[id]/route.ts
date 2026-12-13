import { NextRequest, NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { agreementUpdateSchema } from "@/lib/validation";
import { deleteAgreement, getAgreementDetail, updateAgreement } from "@/lib/services/agreements";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    return NextResponse.json(await getAgreementDetail(id));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await parseJsonBody(request);
    const input = agreementUpdateSchema.parse(body);
    return NextResponse.json(await updateAgreement(id, input));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    return NextResponse.json(await deleteAgreement(id));
  } catch (error) {
    return handleApiError(error);
  }
}
