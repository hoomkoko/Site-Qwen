export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, parsePagination, safeJsonParse } from '@/lib/api-utils';
import { newsletterSchema, validateBody } from '@/lib/validations';
import { log } from '@/lib/logger';

// GET /api/newsletter — admin: list subscribers
export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('newsletter:read');
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);

    const [subscribers, total] = await Promise.all([
      prisma.newsletter.findMany({ orderBy: { subscribedAt: 'desc' }, skip, take: limit }),
      prisma.newsletter.count(),
    ]);

    return successResponse({
      subscribers,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/newsletter — public: subscribe
export async function POST(req: NextRequest) {
  try {
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(newsletterSchema, body);
    if (!validation.success) return validation.response;

    const email = validation.data.email.toLowerCase();

    // Upsert to avoid race condition between check-and-create
    await prisma.newsletter.upsert({
      where: { email },
      update: {},
      create: { email },
    });

    return successResponse({ message: 'Successfully subscribed' }, 201);
  } catch (err: unknown) {
    log('error', 'NEWSLETTER_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}

// DELETE /api/newsletter — unsubscribe by email
export async function DELETE(req: NextRequest) {
  try {
    const email = req.nextUrl.searchParams.get('email');
    if (!email) return errorResponse('Email parameter is required', 400);

    const existing = await prisma.newsletter.findUnique({ where: { email: email.toLowerCase() } });
    if (!existing) return errorResponse('Email not found', 404);

    await prisma.newsletter.delete({ where: { email: email.toLowerCase() } });
    return successResponse({ message: 'Successfully unsubscribed' });
  } catch (err: unknown) {
    log('error', 'NEWSLETTER_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
