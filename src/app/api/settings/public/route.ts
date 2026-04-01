export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-utils";

/** Keys safe to expose publicly (no secrets) */
const PUBLIC_KEYS = [
  "site_name",
  "contact_email",
  "whatsapp_number",
  "phone_number",
  "company_address",
  "tursab_license",
  "tripadvisor_url",
  "getyourguide_id",
  "meta_description",
];

// GET /api/settings/public — returns public site settings without auth
export async function GET() {
  try {
    const settings = await prisma.siteSetting.findMany({
      where: { key: { in: PUBLIC_KEYS } },
    });
    const map: Record<string, string> = {};
    for (const s of settings) map[s.key] = s.value;
    return successResponse({ settings: map });
  } catch {
    return errorResponse("Internal server error", 500);
  }
}
