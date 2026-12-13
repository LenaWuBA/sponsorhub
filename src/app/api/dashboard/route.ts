import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { dashboardQuerySchema } from "@/lib/validation";
import { getDashboard } from "@/lib/services/dashboard";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const query = dashboardQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    );
    return NextResponse.json(await getDashboard(query));
  } catch (error) {
    return handleApiError(error);
  }
}
