import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

// PUT /api/contact/[id] — admin: mark as read
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.contactMessage.findUnique({ where: { id } });
    if (!existing) return errorResponse("Message not found", 404);

    const updated = await prisma.contactMessage.update({
      where: { id },
      data: { isRead: body.isRead ?? true },
    });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/contact/[id] — admin
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;

    const existing = await prisma.contactMessage.findUnique({ where: { id } });
    if (!existing) return errorResponse("Message not found", 404);

    await prisma.contactMessage.delete({ where: { id } });
    return successResponse({ message: "Message deleted" });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
