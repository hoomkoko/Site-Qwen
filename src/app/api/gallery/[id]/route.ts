export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, logAudit, getClientIp } from "@/lib/api-utils";
import { log } from "@/lib/logger";
import { unlink } from "fs/promises";
import { join } from "path";

type Params = { params: Promise<{ id: string }> };

// PUT /api/gallery/[id] — admin update
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.galleryImage.findUnique({ where: { id } });
    if (!existing) return errorResponse("Image not found", 404);

    const image = await prisma.galleryImage.update({
      where: { id },
      data: {
        url: body.url ?? existing.url,
        alt: body.alt !== undefined ? body.alt : existing.alt,
        category: body.category !== undefined ? body.category : existing.category,
        orderIndex: body.orderIndex ?? existing.orderIndex,
        author: body.author !== undefined ? body.author : existing.author,
      },
    });

    return successResponse(image);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/gallery/[id] — admin
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;

    const existing = await prisma.galleryImage.findUnique({ where: { id } });
    if (!existing) return errorResponse("Image not found", 404);

    // Delete physical file for uploads only (fotolar/ are shared, leave them)
    if (existing.url.startsWith('/uploads/')) {
      const filePath = join(process.cwd(), 'public', existing.url);
      await unlink(filePath).catch(() => { /* already missing — ignore */ });
    }

    await prisma.galleryImage.delete({ where: { id } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "DELETE_GALLERY_IMAGE",
      targetType: "GalleryImage",
      targetId: id,
      ip: getClientIp(req),
    });
    log("info", "ADMIN_ACTION", { userId: admin.id, ip: getClientIp(req), details: { action: "DELETE_GALLERY_IMAGE", targetId: id } });

    return successResponse({ message: "Image deleted" });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
