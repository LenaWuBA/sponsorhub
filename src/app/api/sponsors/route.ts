import { NextRequest, NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { sponsorCreateSchema, sponsorListQuerySchema } from "@/lib/validation";
import { createSponsor, listSponsors } from "@/lib/services/sponsors";

export async function GET(request: NextRequest) {
  try {
    const query = sponsorListQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    );
    return NextResponse.json(await listSponsors(query));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await parseJsonBody(request);
    const input = sponsorCreateSchema.parse(body);
    return NextResponse.json(await createSponsor(input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
