export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, validateRequired, isValidEmail, parsePagination, safeJsonParse, validateMaxLength } from "@/lib/api-utils";
import { sendContactNotification } from "@/lib/email";
import { verifyCaptcha } from "@/lib/captcha";
import { log } from "@/lib/logger";

// GET /api/contact — admin: list messages
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const unreadOnly = req.nextUrl.searchParams.get("unread") === "true";

    const where = unreadOnly ? { isRead: false } : {};

    const [messages, total] = await Promise.all([
      prisma.contactMessage.findMany({
        where,
        orderBy: { createdAt: "desc" },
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
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/contact — public: send contact message
export async function POST(req: NextRequest) {
  try {
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const missing = validateRequired(body, ["name", "email", "subject", "message"]);
    if (missing) return errorResponse(`Missing required field: ${missing}`, 400);

    if (typeof body.email !== "string" || !isValidEmail(body.email)) return errorResponse("Invalid email format", 400);

    const tooLong = validateMaxLength(body, { name: 200, email: 254, subject: 300, message: 10000, phone: 30 });
    if (tooLong) return errorResponse(`${tooLong} is too long`, 400);

    // Verify CAPTCHA
    if (body.captchaToken) {
      const valid = await verifyCaptcha(body.captchaToken as string);
      if (!valid) return errorResponse("CAPTCHA verification failed", 400);
    } else if (process.env.HCAPTCHA_SECRET_KEY) {
      return errorResponse("CAPTCHA token is required", 400);
    }

    const message = await prisma.contactMessage.create({
      data: {
        name: body.name as string,
        email: body.email as string,
        phone: (body.phone as string) || null,
        subject: body.subject as string,
        message: body.message as string,
      },
    });

    // Notify admin via email (non-blocking)
    sendContactNotification({
      name: body.name as string,
      email: body.email as string,
      phone: (body.phone as string) || null,
      subject: body.subject as string,
      message: body.message as string,
    });

    return successResponse({ id: message.id, message: "Message sent successfully" }, 201);
  } catch (err: unknown) {
    log("error", "CONTACT_ERROR", { details: { error: String(err) } });
    return errorResponse("Internal server error", 500);
  }
}
