export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { errorResponse, successResponse, safeJsonParse } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

const createFlagSchema = z.object({
  key: z.string().min(1).max(100).regex(/^[a-z0-9_-]+$/, "Key must be lowercase alphanumeric with underscores/hyphens"),
  name: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  variants: z.record(z.string(), z.number()).refine(
    (v) => {
      const total = Object.values(v).reduce((a, b) => a + b, 0);
      return Math.abs(total - 100) < 0.01;
    },
    { message: "Variant allocation must sum to 100" }
  ),
  isActive: z.boolean().optional().default(false),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
});

// GET /api/admin/experiments — list all feature flags
export async function GET(req: NextRequest) {
  const adminCheck = await requireAdmin();
  if (adminCheck instanceof Response) return adminCheck;

  const flags = await prisma.featureFlag.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { results: true } },
    },
  });

  return successResponse(flags);
}

// POST /api/admin/experiments — create new feature flag
export async function POST(req: NextRequest) {
  const adminCheck = await requireAdmin();
  if (adminCheck instanceof Response) return adminCheck;

  const body = await safeJsonParse(req);
  const parsed = createFlagSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Invalid input", 400);
  }

  const { key, name, description, variants, isActive, startDate, endDate } = parsed.data;

  const existing = await prisma.featureFlag.findUnique({ where: { key } });
  if (existing) {
    return errorResponse("A feature flag with this key already exists", 409);
  }

  const flag = await prisma.featureFlag.create({
    data: {
      key,
      name,
      description: description ?? null,
      variants,
      allocation: variants,
      isActive,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    },
  });

  return successResponse(flag, 201);
}
