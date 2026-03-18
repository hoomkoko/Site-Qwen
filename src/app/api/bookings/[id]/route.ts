import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

// GET /api/bookings/[id] — owner or admin
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        tour: true,
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    if (!booking) return errorResponse("Booking not found", 404);
    if (booking.userId !== user.id && user.role !== "ADMIN") {
      return errorResponse("Access denied", 403);
    }

    return successResponse(booking);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/bookings/[id] — admin updates status
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await req.json();

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) return errorResponse("Booking not found", 404);

    // User can only cancel their own; admin can update any status
    if (user.role !== "ADMIN") {
      if (booking.userId !== user.id) return errorResponse("Access denied", 403);
      if (body.status !== "CANCELLED") return errorResponse("You can only cancel your booking", 400);
      if (booking.status !== "PENDING") return errorResponse("Only pending bookings can be cancelled", 400);
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: {
        status: body.status ?? booking.status,
        paymentStatus: body.paymentStatus ?? booking.paymentStatus,
        iyzicoToken: body.iyzicoToken ?? booking.iyzicoToken,
        iyzicoPaymentId: body.iyzicoPaymentId ?? booking.iyzicoPaymentId,
      },
      include: { tour: { select: { id: true, title: true, slug: true } } },
    });

    return successResponse(updated);
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/bookings/[id] — admin only
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) return errorResponse("Booking not found", 404);

    await prisma.booking.delete({ where: { id } });
    return successResponse({ message: "Booking deleted" });
  } catch (err: unknown) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
