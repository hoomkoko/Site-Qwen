export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getVariant } from "@/lib/feature-flags";

// GET /api/experiments/[key]?visitorId=abc123
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  const { key } = await params;
  const visitorId = req.nextUrl.searchParams.get("visitorId");

  if (!visitorId || visitorId.length < 1 || visitorId.length > 200) {
    return errorResponse("visitorId query param is required", 400);
  }

  const variant = await getVariant(key, visitorId);

  return successResponse({ variant, flagKey: key, visitorId });
}
