export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse, parsePagination, safeJsonParse } from '@/lib/api-utils';
import { contactSchema, validateBody } from '@/lib/validations';
import { sendContactNotification } from '@/lib/email';
import { verifyCaptcha } from '@/lib/captcha';
import { log } from '@/lib/logger';

// GET /api/contact — admin: list messages
export async function GET(req: NextRequest) {
  try {
    await requireAdminCapability('messages:manage');
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const unreadOnly = req.nextUrl.searchParams.get('unread') === 'true';

    const where = unreadOnly ? { isRead: false } : {};

    const [messages, total] = await Promise.all([
      prisma.contactMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.contactMessage.count({ where }),
    ]);

    return successResponse({
      messages,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse('Internal server error', 500);
  }
}

// POST /api/contact — public: send contact message
export async function POST(req: NextRequest) {
  try {
    const body = await safeJsonParse(req);
    if (!body) return errorResponse('Invalid JSON body', 400);

    const validation = validateBody(contactSchema, body);
    if (!validation.success) return validation.response;
    const { name, email, phone, subject, message, captchaToken } = validation.data;

    // Verify CAPTCHA
    if (captchaToken) {
      const valid = await verifyCaptcha(captchaToken);
      if (!valid) return errorResponse('CAPTCHA verification failed', 400);
    } else if (process.env.HCAPTCHA_SECRET_KEY) {
      return errorResponse('CAPTCHA token is required', 400);
    }

    const msg = await prisma.contactMessage.create({
      data: {
        name,
        email,
        phone: phone || null,
        subject,
        message,
      },
    });

    // Notify admin via email (non-blocking)
    sendContactNotification({
      name,
      email,
      phone: phone || null,
      subject,
      message,
    });

    return successResponse({ id: msg.id, message: 'Message sent successfully' }, 201);
  } catch (err: unknown) {
    log('error', 'CONTACT_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
