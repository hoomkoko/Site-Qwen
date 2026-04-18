export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';
import { getCurrentUser, requireAdminCapability, AuthError } from '@/lib/auth';
import { hasAdminAccess } from '@/features/admin/shared/utils/permissions';
import {
  errorResponse,
  successResponse,
  safeJsonParse,
  safeParseDate,
  slugify,
  logAudit,
  getClientIp,
} from '@/lib/api-utils';
import { buildPostAuditSnapshot } from '@/features/admin/shared/lib/admin-audit-snapshots';
import { updatePostSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';
import { sanitizePostUploadAssets } from '@/lib/non-gallery-upload-assets';

type Params = { params: Promise<{ slug: string }> };

// GET /api/posts/[slug] — public single post + increment views
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { slug } = await params;
    const wantsPreview = req.nextUrl.searchParams.get('preview') === '1';
    const previewUser = wantsPreview ? await getCurrentUser() : null;
    const canPreview = wantsPreview && hasAdminAccess(previewUser?.role);

    const post = await prisma.post.findFirst({
      where: canPreview
        ? { slug }
        : {
            slug,
            status: 'published',
            date: { lte: new Date() },
          },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    });

    if (!post) return errorResponse('Post not found', 404);

    if (!canPreview) {
      prisma.post.update({ where: { slug }, data: { views: { increment: 1 } } }).catch(() => {});
    }

    return successResponse(await sanitizePostUploadAssets(post));
  } catch (err: unknown) {
    log('error', 'POST_DETAIL_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// PUT /api/posts/[slug] — admin update
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('posts:manage');
    const { slug } = await params;
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const existing = await prisma.post.findUnique({ where: { slug } });
    if (!existing) return errorResponse('Post not found', 404);

    const validation = validateBody(updatePostSchema, body);
    if (!validation.success) return validation.response;
    const data = validation.data;
    const beforeSnapshot = buildPostAuditSnapshot(existing);

    // If slug is being changed, check uniqueness
    let newSlug = existing.slug;
    if (data.slug && data.slug !== slug) {
      newSlug = slugify(data.slug);
      const conflict = await prisma.post.findUnique({ where: { slug: newSlug } });
      if (conflict) return errorResponse('Slug already in use', 409);
    }

    const parsedDate = data.date ? safeParseDate(data.date) : null;
    if (data.date && !parsedDate) return errorResponse('Invalid date format', 400);

    const sanitizedPayload = await sanitizePostUploadAssets({
      content: data.content !== undefined ? data.content : existing.content,
      image: data.image !== undefined ? data.image : existing.image,
      ogImage: data.ogImage !== undefined ? data.ogImage : existing.ogImage,
    });

    const post = await prisma.post.update({
      where: { slug },
      data: {
        title: data.title ?? existing.title,
        slug: newSlug,
        content:
          sanitizedPayload.content !== undefined
            ? ((sanitizedPayload.content ?? Prisma.DbNull) as Prisma.InputJsonValue)
            : ((existing.content ?? Prisma.DbNull) as Prisma.InputJsonValue),
        status: data.status ?? existing.status,
        image:
          sanitizedPayload.image !== undefined
            ? (sanitizedPayload.image as string | null)
            : existing.image,
        date: parsedDate ?? existing.date,
        categories: data.categories ?? existing.categories,
        isCornerstone: data.isCornerstone ?? existing.isCornerstone,
        metaDescription:
          data.metaDescription !== undefined ? data.metaDescription : existing.metaDescription,
        focusKeyphrase:
          data.focusKeyphrase !== undefined ? data.focusKeyphrase : existing.focusKeyphrase,
        canonicalUrl: data.canonicalUrl !== undefined ? data.canonicalUrl : existing.canonicalUrl,
        ogImage:
          sanitizedPayload.ogImage !== undefined
            ? (sanitizedPayload.ogImage as string | null)
            : existing.ogImage,
        seoScore: data.seoScore !== undefined ? data.seoScore : existing.seoScore,
        readability: data.readability !== undefined ? data.readability : existing.readability,
        outgoingLinks: data.outgoingLinks ?? existing.outgoingLinks,
        incomingLinks: data.incomingLinks ?? existing.incomingLinks,
      },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'UPDATE_POST',
      targetType: 'Post',
      targetId: post.id,
      metadata: {
        slug: post.slug,
        title: post.title,
        before: beforeSnapshot,
        after: buildPostAuditSnapshot(post),
      },
      ip: getClientIp(req),
    });

    return successResponse(await sanitizePostUploadAssets(post));
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/posts/[slug] — admin
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = await requireAdminCapability('posts:manage');
    const { slug } = await params;

    const existing = await prisma.post.findUnique({ where: { slug } });
    if (!existing) return errorResponse('Post not found', 404);

    await prisma.post.delete({ where: { slug } });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'DELETE_POST',
      targetType: 'Post',
      targetId: existing.id,
      metadata: {
        slug,
        title: existing.title,
        before: buildPostAuditSnapshot(existing),
        after: { deleted: true },
      },
      ip: getClientIp(req),
    });
    log('info', 'ADMIN_ACTION', {
      userId: admin.id,
      ip: getClientIp(req),
      details: { action: 'DELETE_POST', targetId: existing.id },
    });

    return successResponse({ message: 'Post deleted' });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}
