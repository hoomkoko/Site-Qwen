export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  slugify,
  parsePagination,
  safeJsonParse,
  getClientIp,
  handlePrismaUniqueError,
  logAudit,
} from '@/lib/api-utils';
import { buildPostAuditSnapshot } from '@/features/admin/shared/lib/admin-audit-snapshots';
import { createPostSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';
import { sanitizePostUploadAssets } from '@/lib/non-gallery-upload-assets';

// GET /api/posts — public list
export async function GET(req: NextRequest) {
  try {
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const category = req.nextUrl.searchParams.get('category');
    const search = req.nextUrl.searchParams.get('search');

    const where: Record<string, unknown> = {
      status: 'published',
      date: { lte: new Date() },
    };
    if (category) where.categories = { has: category };
    if (search) {
      where.OR = [{ title: { contains: search, mode: 'insensitive' } }];
    }

    const cursor = req.nextUrl.searchParams.get('cursor');
    let paginationArgs: Record<string, unknown>;
    if (cursor) {
      paginationArgs = { take: limit, skip: 1, cursor: { id: cursor } };
    } else {
      paginationArgs = { take: limit, skip };
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        include: {
          author: { select: { id: true, name: true, image: true } },
        },
        orderBy: { date: 'desc' },
        ...paginationArgs,
      }),
      prisma.post.count({ where }),
    ]);

    const hasMore = posts.length === limit;
    const nextCursor = hasMore && posts.length > 0 ? posts[posts.length - 1].id : null;

    return successResponse({
      posts: await Promise.all(posts.map((post) => sanitizePostUploadAssets(post))),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit), nextCursor, hasMore },
    });
  } catch (err: unknown) {
    log('error', 'POSTS_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/posts — admin creates post
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminCapability('posts:manage');
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(createPostSchema, body);
    if (!validation.success) return validation.response;
    const data = validation.data;

    const slug = data.slug ? slugify(data.slug) : slugify(data.title);

    const existing = await prisma.post.findUnique({ where: { slug } });
    if (existing) return errorResponse('A post with this slug already exists', 409);

    const sanitizedContent = await sanitizePostUploadAssets({
      content: data.content ?? Prisma.DbNull,
      image: data.image ?? null,
      ogImage: data.ogImage ?? null,
    });

    const post = await prisma.post.create({
      data: {
        title: data.title,
        slug,
        content: sanitizedContent.content
          ? (sanitizedContent.content as Prisma.InputJsonValue)
          : Prisma.DbNull,
        status: data.status,
        image: typeof sanitizedContent.image === 'string' ? sanitizedContent.image || null : null,
        authorId: admin.id,
        date: data.date ? new Date(data.date) : new Date(),
        categories: data.categories || [],
        isCornerstone: data.isCornerstone,
        metaDescription: data.metaDescription || null,
        focusKeyphrase: data.focusKeyphrase || null,
        canonicalUrl: data.canonicalUrl || null,
        ogImage:
          typeof sanitizedContent.ogImage === 'string' ? sanitizedContent.ogImage || null : null,
        seoScore: data.seoScore || null,
        readability: data.readability || null,
      },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    });

    await logAudit({
      userId: admin.id,
      userEmail: admin.email ?? '',
      action: 'CREATE_POST',
      targetType: 'Post',
      targetId: post.id,
      metadata: {
        slug: post.slug,
        title: post.title,
        after: buildPostAuditSnapshot(post),
      },
      ip: getClientIp(req),
    });

    return successResponse(await sanitizePostUploadAssets(post), 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    return errorResponse('Internal server error', 500);
  }
}
