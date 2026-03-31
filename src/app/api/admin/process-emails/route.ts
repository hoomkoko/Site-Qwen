import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { processScheduledEmails, processAbandonedCartEmails } from "@/lib/email-scheduler";

// POST /api/admin/process-emails — admin triggers email queue processing + abandoned cart reminders
export async function POST() {
  try {
    await requireAdmin();

    const [scheduled, abandoned] = await Promise.all([
      processScheduledEmails(),
      processAbandonedCartEmails(),
    ]);

    return successResponse({ scheduled, abandoned });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Email işleme başarısız", 500);
  }
}
