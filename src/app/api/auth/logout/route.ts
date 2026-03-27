export const dynamic = "force-dynamic";
import { removeSessionCookie } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-utils";
import { log } from "@/lib/logger";

export async function POST() {
  try {
    await removeSessionCookie();
    return successResponse({ message: "Logged out" });
  } catch (err: unknown) {
    log("error", "LOGOUT_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
