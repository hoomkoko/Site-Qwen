export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma";
import { requireAdmin } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { getExperimentStats } from "@/lib/feature-flags";

const updateFlagSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(500).nullable().optional(),
  variants: z
    .record(z.string(), z.number())
    .refine(
      (v) => {
        const total = Object.values(v).reduce((a, b) => a + b, 0);
        return Math.abs(total - 100) < 0.01;
      },
      { message: "Variant allocation must sum to 100" }
    )
    .optional(),
  isActive: z.boolean().optional(),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
  targetAudience: z.record(z.string(), z.unknown()).nullable().optional(),
});

// GET /api/admin/experiments/[id] — detailed stats for one flag
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminCheck = await requireAdmin();
  if (adminCheck instanceof Response) return adminCheck;

  const { id } = await params;

  const flag = await prisma.featureFlag.findUnique({
    where: { id },
    include: { _count: { select: { results: true } } },
  });

  if (!flag) return errorResponse("Feature flag not found", 404);

  const stats = await getExperimentStats(id);

  return successResponse({ ...flag, stats });
}

// PUT /api/admin/experiments/[id] — update flag
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminCheck = await requireAdmin();
  if (adminCheck instanceof Response) return adminCheck;

  const { id } = await params;
  const body = await safeJsonParse(req);
  const parsed = updateFlagSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Invalid input", 400);
  }

  const { variants, startDate, endDate, targetAudience, ...rest } = parsed.data;

  const flag = await prisma.featureFlag.update({
    where: { id },
    data: {
      ...rest,
      ...(variants !== undefined && { variants, allocation: variants }),
      ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
      ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      ...(targetAudience !== undefined && {
        targetAudience: targetAudience === null ? Prisma.JsonNull : (targetAudience as Prisma.InputJsonValue),
      }),
    },
  });

  return successResponse(flag);
}

// DELETE /api/admin/experiments/[id] — delete flag (cascades ExperimentResults)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminCheck = await requireAdmin();
  if (adminCheck instanceof Response) return adminCheck;

  const { id } = await params;

  await prisma.featureFlag.delete({ where: { id } });

  return successResponse({ deleted: true });
}
