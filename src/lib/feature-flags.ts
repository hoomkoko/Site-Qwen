import { prisma } from "@/lib/prisma";
import { createHash } from "crypto";

export interface VariantAssignment {
  variant: string;
  flagKey: string;
}

/**
 * Deterministically assign a variant to a visitor based on their ID.
 * Uses SHA-256 hash to produce a stable 0-99 bucket for the visitor.
 * Sticks to the same variant on repeat calls (stored in ExperimentResult).
 */
export async function getVariant(
  flagKey: string,
  visitorId: string
): Promise<string> {
  const flag = await prisma.featureFlag.findUnique({
    where: { key: flagKey },
    select: {
      id: true,
      isActive: true,
      startDate: true,
      endDate: true,
      variants: true,
      allocation: true,
    },
  });

  if (!flag || !flag.isActive) return "control";

  const now = new Date();
  if (flag.startDate && now < flag.startDate) return "control";
  if (flag.endDate && now > flag.endDate) return "control";

  // Check for existing sticky assignment
  const existing = await prisma.experimentResult.findUnique({
    where: { flagId_visitorId: { flagId: flag.id, visitorId } },
    select: { variant: true },
  });
  if (existing) return existing.variant;

  // Deterministic bucket (0-99) from hash
  const hash = createHash("sha256").update(`${flagKey}:${visitorId}`).digest();
  const bucket = hash[0] % 100;

  const variants = Array.isArray(flag.variants) ? (flag.variants as string[]) : [];
  const allocation = flag.allocation as Record<string, number>;

  let cumulative = 0;
  let assignedVariant = "control";

  for (const variant of variants) {
    cumulative += allocation[variant] ?? 0;
    if (bucket < cumulative) {
      assignedVariant = variant;
      break;
    }
  }

  // Store sticky assignment
  await prisma.experimentResult.upsert({
    where: { flagId_visitorId: { flagId: flag.id, visitorId } },
    create: { flagId: flag.id, visitorId, variant: assignedVariant },
    update: {},
  });

  return assignedVariant;
}

/**
 * Record a conversion event for this visitor/flag combo.
 */
export async function trackConversion(
  flagKey: string,
  visitorId: string
): Promise<boolean> {
  const flag = await prisma.featureFlag.findUnique({
    where: { key: flagKey },
    select: { id: true },
  });
  if (!flag) return false;

  const updated = await prisma.experimentResult.updateMany({
    where: { flagId: flag.id, visitorId, converted: false },
    data: { converted: true, convertedAt: new Date() },
  });

  return updated.count > 0;
}

/**
 * Get aggregate stats per variant for a given feature flag.
 */
export async function getExperimentStats(flagId: string) {
  const results = await prisma.experimentResult.groupBy({
    by: ["variant"],
    where: { flagId },
    _count: { _all: true, converted: true },
  });

  return results.map((r) => ({
    variant: r.variant,
    total: r._count._all,
    conversions: r._count.converted,
    conversionRate:
      r._count._all > 0
        ? Math.round((r._count.converted / r._count._all) * 10000) / 100
        : 0,
  }));
}
