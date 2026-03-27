export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, parsePagination } from "@/lib/api-utils";
import { log } from "@/lib/logger";

// GET /api/destinations — public
export async function GET(req: NextRequest) {
  try {
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);

    const [destinations, total] = await Promise.all([
      prisma.destination.findMany({ orderBy: { orderIndex: "asc" }, skip, take: limit }),
      prisma.destination.count(),
    ]);

    return successResponse({
      destinations,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    log("error", "DESTINATIONS_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/destinations — admin
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();
    if (!body.name) return errorResponse("Name is required", 400);

    const destination = await prisma.destination.create({
      data: {
        name: body.name,
        image: body.image || null,
        tourCount: body.tourCount || null,
        langKey: body.langKey || null,
        orderIndex: body.orderIndex ?? 0,
      },
    });

    return successResponse(destination, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
