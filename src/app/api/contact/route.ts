import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, validateRequired, isValidEmail, parsePagination } from "@/lib/api-utils";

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
    const body = await req.json();

    const missing = validateRequired(body, ["name", "email", "subject", "message"]);
    if (missing) return errorResponse(`Missing required field: ${missing}`, 400);
    if (!isValidEmail(body.email)) return errorResponse("Invalid email format", 400);

    const message = await prisma.contactMessage.create({
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone || null,
        subject: body.subject,
        message: body.message,
      },
    });

    return successResponse({ id: message.id, message: "Message sent successfully" }, 201);
  } catch {
    return errorResponse("Internal server error", 500);
  }
}
