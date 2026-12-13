import { NextRequest, NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { sponsorUpdateSchema } from "@/lib/validation";
import { deleteSponsor, getSponsorDetail, updateSponsor } from "@/lib/services/sponsors";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    return NextResponse.json(await getSponsorDetail(id));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await parseJsonBody(request);
    const input = sponsorUpdateSchema.parse(body);
    return NextResponse.json(await updateSponsor(id, input));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    return NextResponse.json(await deleteSponsor(id));
  } catch (error) {
    return handleApiError(error);
  }
}
