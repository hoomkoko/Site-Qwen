export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse } from "@/lib/api-utils";
import { z } from "zod";

const updateSchema = z.object({
  tourId: z.string().optional().nullable(),
  type: z.enum(["SURGE", "EARLY_BIRD", "LAST_MINUTE", "SEASONAL", "GROUP"]).optional(),
  name: z.string().min(1).max(100).optional(),
  multiplier: z.number().positive().min(0.1).max(5).optional(),
  priority: z.number().int().optional(),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  minDaysBefore: z.number().int().positive().optional().nullable(),
  maxDaysBefore: z.number().int().positive().optional().nullable(),
  minOccupancy: z.number().min(0).max(1).optional().nullable(),
  minGroupSize: z.number().int().positive().optional().nullable(),
  maxGroupSize: z.number().int().positive().optional().nullable(),
  isActive: z.boolean().optional(),
});

// PUT /api/admin/pricing-rules/[id]
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Validation error", 400);
    }

    const { startDate, endDate, ...rest } = parsed.data;

    const rule = await prisma.pricingRule.update({
      where: { id },
      data: {
        ...rest,
        ...(startDate !== undefined ? { startDate: startDate ? new Date(startDate) : null } : {}),
        ...(endDate !== undefined ? { endDate: endDate ? new Date(endDate) : null } : {}),
      },
    });

    return successResponse({ rule });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/admin/pricing-rules/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    await prisma.pricingRule.delete({ where: { id } });

    return successResponse({ deleted: true });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
