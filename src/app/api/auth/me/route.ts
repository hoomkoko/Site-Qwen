export const dynamic = "force-dynamic";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { log } from "@/lib/logger";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return errorResponse("Unauthorized", 401);
    return successResponse({ user });
  } catch (err: unknown) {
    log("error", "AUTH_ME_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
