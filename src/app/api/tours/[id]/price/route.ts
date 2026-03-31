export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { calculateDynamicPrice } from "@/lib/dynamic-pricing";

// GET /api/tours/[id]/price?date=2026-07-15&groupSize=4
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = req.nextUrl;

  const dateStr = searchParams.get("date");
  const groupSizeStr = searchParams.get("groupSize") ?? "1";

  if (!dateStr) return errorResponse("date query param is required", 400);

  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return errorResponse("Invalid date format", 400);

  const groupSize = Math.max(1, parseInt(groupSizeStr));

  try {
    const result = await calculateDynamicPrice(id, date, groupSize);
    return successResponse(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    if (msg.startsWith("Tour not found")) return errorResponse(msg, 404);
    return errorResponse("Internal server error", 500);
  }
}
