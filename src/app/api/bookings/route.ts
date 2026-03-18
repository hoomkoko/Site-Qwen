import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, validateRequired, parsePagination } from "@/lib/api-utils";

// GET /api/bookings — user gets own bookings, admin gets all
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
    const isAdmin = user.role === "ADMIN";

    const where = isAdmin ? {} : { userId: user.id };

    const statusFilter = req.nextUrl.searchParams.get("status");
    if (statusFilter) {
      Object.assign(where, { status: statusFilter.toUpperCase() });
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          tour: { select: { id: true, title: true, slug: true, mainImage: true, price: true } },
          user: isAdmin ? { select: { id: true, name: true, email: true } } : false,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.booking.count({ where }),
    ]);

    return successResponse({
      bookings,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/bookings — authenticated user creates booking
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();

    const missing = validateRequired(body, ["tourId"]);
    if (missing) return errorResponse(`Missing required field: ${missing}`, 400);

    const tour = await prisma.tour.findUnique({ where: { id: body.tourId } });
    if (!tour) return errorResponse("Tour not found", 404);

    const adultCount = parseInt(body.adultCount) || 1;
    const childCount = parseInt(body.childCount) || 0;

    // Calculate total price
    let totalPrice = 0;
    if (tour.pricingType === "PER_PERSON") {
      const adultUnitPrice = tour.adultPrice ?? tour.price;
      const childUnitPrice = tour.childPrice ?? tour.price * 0.5;
      totalPrice = adultUnitPrice * adultCount + childUnitPrice * childCount;
    } else {
      totalPrice = tour.price;
    }

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        tourId: body.tourId,
        adultCount,
        childCount,
        totalPrice,
        status: "PENDING",
      },
      include: {
        tour: { select: { id: true, title: true, slug: true, mainImage: true } },
      },
    });

    return successResponse(booking, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
