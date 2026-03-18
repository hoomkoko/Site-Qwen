import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, validateRequired, slugify } from "@/lib/api-utils";

// GET /api/locations — public list
export async function GET() {
  try {
    const locations = await prisma.tourLocation.findMany({
      include: { _count: { select: { tours: true } } },
      orderBy: { name: "asc" },
    });
    return successResponse(locations);
  } catch {
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/locations — admin
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();

    const missing = validateRequired(body, ["name"]);
    if (missing) return errorResponse(`Missing required field: ${missing}`, 400);

    const slug = body.slug || slugify(body.name);

    const location = await prisma.tourLocation.create({
      data: {
        name: body.name,
        slug,
        image: body.image || null,
        country: body.country || null,
      },
    });

    return successResponse(location, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
