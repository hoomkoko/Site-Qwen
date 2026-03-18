import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, slugify } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

// PUT /api/locations/[id] — admin update
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.tourLocation.findUnique({ where: { id } });
    if (!existing) return errorResponse("Location not found", 404);

    const data: Record<string, unknown> = {};
    if (body.name !== undefined) {
      data.name = body.name;
      data.slug = body.slug || slugify(body.name);
    }
    if (body.image !== undefined) data.image = body.image || null;
    if (body.country !== undefined) data.country = body.country || null;

    const updated = await prisma.tourLocation.update({ where: { id }, data });
    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/locations/[id] — admin
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;

    const existing = await prisma.tourLocation.findUnique({ where: { id } });
    if (!existing) return errorResponse("Location not found", 404);

    await prisma.tourLocation.delete({ where: { id } });
    return successResponse({ message: "Location deleted" });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
