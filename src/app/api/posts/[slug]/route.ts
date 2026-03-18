import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";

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
  } catch {
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/posts/[slug] — admin update
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { slug } = await params;
    const body = await req.json();

    const existing = await prisma.post.findUnique({ where: { slug } });
    if (!existing) return errorResponse("Post not found", 404);

    // If slug is being changed, check uniqueness
    if (body.slug && body.slug !== slug) {
      const conflict = await prisma.post.findUnique({ where: { slug: body.slug } });
      if (conflict) return errorResponse("Slug already in use", 409);
    }

    const post = await prisma.post.update({
      where: { slug },
      data: {
        title: body.title ?? existing.title,
        slug: body.slug ?? existing.slug,
        content: body.content !== undefined ? body.content : existing.content,
        status: body.status ?? existing.status,
        image: body.image !== undefined ? body.image : existing.image,
        date: body.date ? new Date(body.date) : existing.date,
        categories: body.categories ?? existing.categories,
        isCornerstone: body.isCornerstone ?? existing.isCornerstone,
        metaDescription: body.metaDescription !== undefined ? body.metaDescription : existing.metaDescription,
        focusKeyphrase: body.focusKeyphrase !== undefined ? body.focusKeyphrase : existing.focusKeyphrase,
        seoScore: body.seoScore !== undefined ? body.seoScore : existing.seoScore,
        readability: body.readability !== undefined ? body.readability : existing.readability,
        outgoingLinks: body.outgoingLinks ?? existing.outgoingLinks,
        incomingLinks: body.incomingLinks ?? existing.incomingLinks,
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
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { slug } = await params;

    const existing = await prisma.post.findUnique({ where: { slug } });
    if (!existing) return errorResponse("Post not found", 404);

    await prisma.post.delete({ where: { slug } });
    return successResponse({ message: "Post deleted" });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
