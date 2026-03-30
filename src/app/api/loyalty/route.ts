export const dynamic = "force-dynamic";
import { requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getUserLoyalty } from "@/lib/loyalty";
import { log } from "@/lib/logger";

// GET /api/loyalty — current user's loyalty status and tier
export async function GET() {
  try {
    const user = await requireAuth();
    const loyalty = await getUserLoyalty(user.id);
    return successResponse(loyalty);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log("error", "LOYALTY_GET_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
