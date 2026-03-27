export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse, isValidStatus, safeParseDate, validateMaxLength, slugify, logAudit, getClientIp } from "@/lib/api-utils";
import { log } from "@/lib/logger";

const POST_STATUSES = ["draft", "published"];

type Params = { params: Promise<{ slug: string }> };

// GET /api/posts/[slug] — public single post + increment views
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { slug } = await params;

    const post = await prisma.post.findUnique({
      where: { slug },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    });

    if (!post) return errorResponse("Post not found", 404);

    // Increment views in background
    prisma.post.update({ where: { slug }, data: { views: { increment: 1 } } }).catch(() => {});

    return successResponse(post);
  } catch (err: unknown) {
    log("error", "POST_DETAIL_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/posts/[slug] — admin update
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { slug } = await params;
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const existing = await prisma.post.findUnique({ where: { slug } });
    if (!existing) return errorResponse("Post not found", 404);

    const tooLong = validateMaxLength(body, { title: 300, content: 100000, metaDescription: 500 });
    if (tooLong) return errorResponse(`${tooLong} is too long`, 400);

    if (body.status && !isValidStatus(body.status, POST_STATUSES)) {
      return errorResponse("Invalid status. Allowed: draft, published", 400);
    }

    // If slug is being changed, check uniqueness
    if (body.slug && body.slug !== slug) {
      const newSlug = slugify(body.slug as string);
      const conflict = await prisma.post.findUnique({ where: { slug: newSlug } });
      if (conflict) return errorResponse("Slug already in use", 409);
      body.slug = newSlug;
    }

    const parsedDate = body.date ? safeParseDate(body.date) : null;
    if (body.date && !parsedDate) return errorResponse("Invalid date format", 400);

    const post = await prisma.post.update({
      where: { slug },
      data: {
        title: (body.title as string) ?? existing.title,
        slug: (body.slug as string) ?? existing.slug,
        content: body.content !== undefined ? ((body.content ?? Prisma.DbNull) as Prisma.InputJsonValue) : (existing.content ?? Prisma.DbNull) as Prisma.InputJsonValue,
        status: (body.status as string) ?? existing.status,
        image: body.image !== undefined ? (body.image as string) : existing.image,
        date: parsedDate ?? existing.date,
        categories: (body.categories as string[]) ?? existing.categories,
        isCornerstone: (body.isCornerstone as boolean) ?? existing.isCornerstone,
        metaDescription: body.metaDescription !== undefined ? (body.metaDescription as string) : existing.metaDescription,
        focusKeyphrase: body.focusKeyphrase !== undefined ? (body.focusKeyphrase as string) : existing.focusKeyphrase,
        seoScore: body.seoScore !== undefined ? (body.seoScore as string) : existing.seoScore,
        readability: body.readability !== undefined ? (body.readability as string) : existing.readability,
        outgoingLinks: (body.outgoingLinks as number) ?? existing.outgoingLinks,
        incomingLinks: (body.incomingLinks as number) ?? existing.incomingLinks,
      },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    });

    return successResponse(post);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/posts/[slug] — admin
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { slug } = await params;

    const existing = await prisma.post.findUnique({ where: { slug } });
    if (!existing) return errorResponse("Post not found", 404);

    await prisma.post.delete({ where: { slug } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? "",
      action: "DELETE_POST",
      targetType: "Post",
      targetId: existing.id,
      metadata: { title: existing.title, slug },
      ip: getClientIp(req),
    });
    log("info", "ADMIN_ACTION", { userId: admin.id, ip: getClientIp(req), details: { action: "DELETE_POST", targetId: existing.id } });

    return successResponse({ message: "Post deleted" });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
