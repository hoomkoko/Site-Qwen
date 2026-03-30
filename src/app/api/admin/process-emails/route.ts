import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { processScheduledEmails } from "@/lib/email-scheduler";

// POST /api/admin/process-emails — admin triggers email queue processing
export async function POST() {
  try {
    await requireAdmin();

    const result = await processScheduledEmails();

    return successResponse(result);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Email işleme başarısız", 500);
  }
}
