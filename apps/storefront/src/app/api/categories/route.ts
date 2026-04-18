export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  successResponse,
  slugify,
  safeJsonParse,
  handlePrismaUniqueError,
} from '@/lib/api-utils';
import { createCategorySchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';

// GET /api/categories — public list
export async function GET() {
  try {
    const categories = await prisma.tourCategory.findMany({
      include: { _count: { select: { tours: true } } },
      orderBy: [{ orderIndex: 'asc' }, { name: 'asc' }],
    });
    return successResponse(categories);
  } catch (err: unknown) {
    log('error', 'CATEGORIES_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/categories — admin
export async function POST(req: NextRequest) {
  try {
    await requireAdminCapability('taxonomy:manage');
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(createCategorySchema, body);
    if (!validation.success) return validation.response;
    const {
      name,
      slug: bodySlug,
      color,
      image,
      description,
      isVisible,
      orderIndex,
    } = validation.data;

    const slug = bodySlug ? slugify(bodySlug) : slugify(name);

    const category = await prisma.tourCategory.create({
      data: {
        name,
        slug,
        color: color ? color.toLowerCase() : null,
        image: image || null,
        description: description || null,
        isVisible,
        orderIndex,
      },
    });

    revalidateTag('tour-facets', 'max');

    return successResponse(category, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    const uniqueErr = handlePrismaUniqueError(err);
    if (uniqueErr) return uniqueErr;
    return errorResponse('Internal server error', 500);
  }
}
