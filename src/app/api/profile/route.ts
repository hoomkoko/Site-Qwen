export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, isValidEmail, safeJsonParse, validateMaxLength } from "@/lib/api-utils";

// GET /api/profile — get current user profile
export async function GET() {
  try {
    const user = await requireAuth();

    const [bookingCount, reviewCount, wishlistCount] = await Promise.all([
      prisma.booking.count({ where: { userId: user.id } }),
      prisma.review.count({ where: { userId: user.id } }),
      prisma.wishlist.count({ where: { userId: user.id } }),
    ]);

    return successResponse({
      ...user,
      stats: { bookingCount, reviewCount, wishlistCount },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/profile — update own profile
export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const tooLong = validateMaxLength(body, { name: 200, email: 254, phone: 30, address: 500, image: 500 });
    if (tooLong) return errorResponse(`${tooLong} is too long`, 400);

    if (body.email && (typeof body.email !== "string" || !isValidEmail(body.email))) {
      return errorResponse("Invalid email format", 400);
    }

    // Check email uniqueness if changing
    if (body.email && body.email !== user.email) {
      const existing = await prisma.user.findUnique({ where: { email: body.email as string } });
      if (existing) return errorResponse("Email already in use", 409);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: body.name ?? user.name,
        email: body.email ?? user.email,
        phone: body.phone !== undefined ? body.phone : user.phone,
        address: body.address !== undefined ? body.address : user.address,
        image: body.image !== undefined ? body.image : user.image,
      },
      omit: { password: true },
    });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
