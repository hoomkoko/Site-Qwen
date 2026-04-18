export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, parsePagination, successResponse } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { sanitizePostUploadAssets } from '@/lib/non-gallery-upload-assets';

export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('posts:manage');

    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const status = req.nextUrl.searchParams.get('status');
    const authorId = req.nextUrl.searchParams.get('authorId');
    const category = req.nextUrl.searchParams.get('category');
    const seoScore = req.nextUrl.searchParams.get('seoScore');
    const readability = req.nextUrl.searchParams.get('readability');
    const publicationState = req.nextUrl.searchParams.get('publicationState');
    const q = req.nextUrl.searchParams.get('q');

    const where: Record<string, unknown> = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (authorId && authorId !== 'all') {
      where.authorId = authorId;
    }

    if (category && category !== 'all') {
      where.categories = { has: category };
    }

    if (seoScore && seoScore !== 'all') {
      where.seoScore = seoScore;
    }

    if (readability && readability !== 'all') {
      where.readability = readability;
    }

    if (publicationState === 'live') {
      where.status = 'published';
      where.date = { lte: new Date() };
    }

    if (publicationState === 'scheduled') {
      where.status = 'published';
      where.date = { gt: new Date() };
    }

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        include: {
          author: { select: { id: true, name: true, image: true } },
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.post.count({ where }),
    ]);

    return successResponse({
      posts: await Promise.all(posts.map((post) => sanitizePostUploadAssets(post))),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, err.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
