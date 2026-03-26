export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, logAudit, getClientIp } from "@/lib/api-utils";
import { log } from "@/lib/logger";

type Params = { params: Promise<{ id: string }> };

// PUT /api/destinations/[id] — admin update
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.destination.findUnique({ where: { id } });
    if (!existing) return errorResponse("Destination not found", 404);

    const data: Record<string, unknown> = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.image !== undefined) data.image = body.image || null;
    if (body.tourCount !== undefined) data.tourCount = body.tourCount;
    if (body.langKey !== undefined) data.langKey = body.langKey;
    if (body.orderIndex !== undefined) data.orderIndex = body.orderIndex;

    const updated = await prisma.destination.update({ where: { id }, data });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "UPDATE_DESTINATION",
      targetType: "Destination",
      targetId: id,
      ip: getClientIp(req),
    });
    log("info", "ADMIN_ACTION", { userId: admin.id, ip: getClientIp(req), details: { action: "UPDATE_DESTINATION", targetId: id } });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/destinations/[id] — admin
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;

    const existing = await prisma.destination.findUnique({ where: { id } });
    if (!existing) return errorResponse("Destination not found", 404);

    await prisma.destination.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "DELETE_DESTINATION",
      targetType: "Destination",
      targetId: id,
      metadata: { name: existing.name },
      ip: getClientIp(req),
    });
    log("info", "ADMIN_ACTION", { userId: admin.id, ip: getClientIp(req), details: { action: "DELETE_DESTINATION", targetId: id } });

    return successResponse({ message: "Destination deleted" });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
