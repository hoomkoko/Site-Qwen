export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse } from "@/lib/api-utils";
import { z } from "zod";

const pricingRuleSchema = z.object({
  tourId: z.string().optional().nullable(),
  type: z.enum(["SURGE", "EARLY_BIRD", "LAST_MINUTE", "SEASONAL", "GROUP"]),
  name: z.string().min(1).max(100),
  multiplier: z.number().positive().min(0.1).max(5),
  priority: z.number().int().default(0),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  minDaysBefore: z.number().int().positive().optional().nullable(),
  maxDaysBefore: z.number().int().positive().optional().nullable(),
  minOccupancy: z.number().min(0).max(1).optional().nullable(),
  minGroupSize: z.number().int().positive().optional().nullable(),
  maxGroupSize: z.number().int().positive().optional().nullable(),
  isActive: z.boolean().default(true),
});

// GET /api/admin/pricing-rules
export async function GET() {
  try {
    await requireAdmin();

    const rules = await prisma.pricingRule.findMany({
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      include: { tour: { select: { id: true, title: true, slug: true } } },
    });

    return successResponse({ rules });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/admin/pricing-rules
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const body = await safeJsonParse(req);
    if (!body) return errorResponse("Invalid JSON body", 400);

    const parsed = pricingRuleSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Validation error", 400);
    }

    const { startDate, endDate, ...rest } = parsed.data;

    const rule = await prisma.pricingRule.create({
      data: {
        ...rest,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
      },
    });

    return successResponse({ rule }, 201);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, err.status);
    return errorResponse("Internal server error", 500);
  }
}
