export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, validateRequired, slugify, safeJsonParse, handlePrismaUniqueError } from "@/lib/api-utils";
import { log } from "@/lib/logger";

// GET /api/categories — public list
export async function GET() {
  try {
    const categories = await prisma.tourCategory.findMany({
      include: { _count: { select: { tours: true } } },
      orderBy: { name: "asc" },
    });
    return successResponse(categories);
  } catch (err: unknown) {
    log("error", "CATEGORIES_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/categories — admin
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const missing = validateRequired(body, ["name"]);
    if (missing) return errorResponse(`Missing required field: ${missing}`, 400);

    const slug = body.slug ? slugify(body.slug as string) : slugify(body.name as string);

    const category = await prisma.tourCategory.create({
      data: {
        name: body.name as string,
        slug,
        description: (body.description as string) || null,
      },
    });

    return successResponse(category, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    return errorResponse("Internal server error", 500);
  }
}
