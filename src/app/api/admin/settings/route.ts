export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, logAudit, getClientIp } from "@/lib/api-utils";
import { log } from "@/lib/logger";

const ALLOWED_KEYS = [
  // Hero / Homepage
  "hero_title",
  "hero_subtitle",
  "hero_gallery_category",
  "hero_image_mode",
  "hero_image_urls",
  // General
  "site_name",
  "contact_email",
  "whatsapp_number",
  "phone_number",
  // SEO
  "meta_description",
  "google_analytics_id",
  "google_tag_manager_id",
  // Business
  "default_currency",
  "tursab_license",
  "company_address",
  // Integrations
  "tripadvisor_url",
  "getyourguide_id",
];

// GET /api/admin/settings — list all settings (admin only)
export async function GET() {
  try {
    await requireAdmin();
    const settings = await prisma.siteSetting.findMany();
    const map: Record<string, string> = {};
    for (const s of settings) map[s.key] = s.value;
    return successResponse({ settings: map });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log("error", "SETTINGS_GET_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// PATCH /api/admin/settings — upsert multiple settings (admin only)
export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return errorResponse("Body must be a key-value object", 400);
    }

    const entries = Object.entries(body).filter(
      ([key, val]) => ALLOWED_KEYS.includes(key) && typeof val === "string"
    );

    if (entries.length === 0) {
      return errorResponse("No valid settings provided", 400);
    }

    await prisma.$transaction(
      entries.map(([key, value]) =>
        prisma.siteSetting.upsert({
          where: { key },
          update: { value: value as string },
          create: { key, value: value as string },
        })
      )
    );

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "UPDATE_SETTINGS",
      targetType: "SiteSetting",
      targetId: "bulk",
      metadata: { keys: entries.map(([k]) => k) },
      ip: getClientIp(req as unknown as NextRequest),
    });

    const settings = await prisma.siteSetting.findMany();
    const map: Record<string, string> = {};
    for (const s of settings) map[s.key] = s.value;
    return successResponse({ settings: map });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    log("error", "SETTINGS_PATCH_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
