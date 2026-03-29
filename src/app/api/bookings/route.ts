export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, parsePagination, safeJsonParse, getClientIp } from "@/lib/api-utils";
import { createBookingSchema, validateBody } from "@/lib/validations";
import { sendBookingConfirmation } from "@/lib/email";
import { log } from "@/lib/logger";
import { calculateBookingPrice } from "@/lib/pricing";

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

    const cursor = req.nextUrl.searchParams.get("cursor");
    let paginationArgs: Record<string, unknown>;
    if (cursor) {
      paginationArgs = { take: limit, skip: 1, cursor: { id: cursor } };
    } else {
      paginationArgs = { take: limit, skip };
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          tour: { select: { id: true, title: true, slug: true, mainImage: true, price: true } },
          user: isAdmin ? { select: { id: true, name: true, email: true } } : false,
        },
        orderBy: { createdAt: "desc" },
        ...paginationArgs,
      }),
      prisma.booking.count({ where }),
    ]);

    const hasMore = bookings.length === limit;
    const nextCursor = hasMore && bookings.length > 0 ? bookings[bookings.length - 1].id : null;

    return successResponse({
      bookings,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit), nextCursor, hasMore },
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
    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const validation = validateBody(createBookingSchema, body);
    if (!validation.success) return validation.response;

    const { tourId, adultCount, childCount } = validation.data;

    const tour = await prisma.tour.findUnique({ where: { id: tourId } });
    if (!tour) return errorResponse("Tour not found", 404);

    // Reject booking for inactive/draft tours
    if (tour.status !== "active") {
      return errorResponse("This tour is not currently available for booking", 400);
    }

    const totalGuests = adultCount + childCount;

    if (adultCount < 1) return errorResponse("At least 1 adult is required", 400);
    if (childCount < 0) return errorResponse("Child count cannot be negative", 400);

    // Capacity check
    if (totalGuests > tour.capacity) {
      return errorResponse(`Booking exceeds tour capacity (max ${tour.capacity} guests)`, 400);
    }

    // Duplicate booking check: prevent same user booking same tour within 10 minutes
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    const duplicateBooking = await prisma.booking.findFirst({
      where: {
        userId: user.id,
        tourId,
        createdAt: { gte: tenMinutesAgo },
        status: { in: ["PENDING", "PAID"] },
      },
    });
    if (duplicateBooking) {
      return errorResponse("You already have a recent booking for this tour. Please wait before booking again.", 409);
    }

    // Calculate total price using centralized pricing
    const totalPrice = calculateBookingPrice(tour, adultCount, childCount);

    if (totalPrice <= 0) {
      return errorResponse("Invalid price calculation", 400);
    }

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        tourId,
        adultCount,
        childCount,
        totalPrice,
        status: "PENDING",
      },
      include: {
        tour: { select: { id: true, title: true, slug: true, mainImage: true } },
      },
    });

    log("info", "BOOKING_CREATED", {
      userId: user.id,
      ip: getClientIp(req),
      details: { bookingId: booking.id, tourId: tour.id, totalPrice, adultCount, childCount },
    });

    // Send booking confirmation email (non-blocking)
    if (user.email) {
      sendBookingConfirmation(
        { id: booking.id, adultCount, childCount, totalPrice, createdAt: booking.createdAt },
        { title: tour.title, slug: tour.slug ?? "" },
        { name: user.name ?? "", email: user.email }
      );
    }

    return successResponse(booking, 201);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
