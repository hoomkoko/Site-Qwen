export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { log } from "@/lib/logger";

const ALLOWED_CATEGORIES = new Set(["fotolar", "uploads", "general"]);
const MAX_LIMIT = 200;

// GET /api/images — public gallery list
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const rawCategory = sp.get("category")?.trim().toLowerCase();
    const rawLimit = parseInt(sp.get("limit") || "100");
    const rawOffset = parseInt(sp.get("offset") || "0");

    const category =
      rawCategory && ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : undefined;
    const limit = Math.min(MAX_LIMIT, Math.max(1, isNaN(rawLimit) ? 100 : rawLimit));
    const offset = Math.max(0, isNaN(rawOffset) ? 0 : rawOffset);

    const where = category
      ? { category: { equals: category, mode: "insensitive" as const } }
      : {};

    const [images, total] = await Promise.all([
      prisma.galleryImage.findMany({
        where,
        orderBy: { orderIndex: "asc" },
        skip: offset,
        take: limit,
      }),
      prisma.galleryImage.count({ where }),
    ]);

    return successResponse({ images, total });
  } catch (err: unknown) {
    log("error", "IMAGES_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
