export const dynamic = "force-dynamic";
import { removeSessionCookie } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-utils";

export async function POST() {
  try {
    await removeSessionCookie();
    return successResponse({ message: "Logged out" });
  } catch {
    return errorResponse("Internal server error", 500);
  }
}
