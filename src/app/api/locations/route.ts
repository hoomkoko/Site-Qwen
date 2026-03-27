export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, validateRequired, slugify, safeJsonParse, handlePrismaUniqueError } from "@/lib/api-utils";
import { log } from "@/lib/logger";

// GET /api/locations — public list
export async function GET() {
  try {
    const locations = await prisma.tourLocation.findMany({
      include: { _count: { select: { tours: true } } },
      orderBy: { name: "asc" },
    });
    return successResponse(locations);
  } catch (err: unknown) {
    log("error", "LOCATIONS_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/locations — admin
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const missing = validateRequired(body, ["name"]);
    if (missing) return errorResponse(`Missing required field: ${missing}`, 400);

    const slug = body.slug ? slugify(body.slug as string) : slugify(body.name as string);

    const location = await prisma.tourLocation.create({
      data: {
        name: body.name as string,
        slug,
        image: (body.image as string) || null,
        country: (body.country as string) || null,
      },
    });

    return successResponse(location, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    return errorResponse("Internal server error", 500);
  }
}
