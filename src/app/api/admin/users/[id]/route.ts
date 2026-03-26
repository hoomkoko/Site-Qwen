export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, logAudit, getClientIp } from "@/lib/api-utils";
import { log } from "@/lib/logger";

type Params = { params: Promise<{ id: string }> };

// PUT /api/admin/users/[id] — admin update user role
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = await req.json();

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return errorResponse("User not found", 404);

    const data: Record<string, unknown> = {};
    if (body.role !== undefined) {
      const validRoles = ["CUSTOMER", "ADMIN", "GUIDE"];
      if (!validRoles.includes(body.role)) {
        return errorResponse("Invalid role. Must be CUSTOMER, ADMIN, or GUIDE", 400);
      }
      data.role = body.role;
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "UPDATE_USER_ROLE",
      targetType: "User",
      targetId: id,
      metadata: { oldRole: user.role, newRole: body.role },
      ip: getClientIp(req),
    });
    log("info", "ADMIN_ACTION", { userId: admin.id, ip: getClientIp(req), details: { action: "UPDATE_USER_ROLE", targetId: id, oldRole: user.role, newRole: body.role } });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
