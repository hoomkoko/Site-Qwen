import { prisma } from "@/lib/prisma";
import { log } from "@/lib/logger";

export type LoyaltyTier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";

interface TierConfig {
  tier: LoyaltyTier;
  minPoints: number;
  minBookings: number;
  discount: number;
  label: string;
}

export const TIER_CONFIG: TierConfig[] = [
  { tier: "PLATINUM", minPoints: 5000, minBookings: 20, discount: 15, label: "Platinum" },
  { tier: "GOLD",     minPoints: 2000, minBookings: 10, discount: 10, label: "Gold"     },
  { tier: "SILVER",   minPoints: 500,  minBookings: 3,  discount: 5,  label: "Silver"   },
  { tier: "BRONZE",   minPoints: 0,    minBookings: 0,  discount: 0,  label: "Bronze"   },
];

export const ACTION_POINTS: Record<string, number> = {
  BOOKING: 100,
  REVIEW: 50,
  REFERRAL: 200,
};

export function calculateTierForStats(totalPoints: number, bookingCount: number): TierConfig {
  return (
    TIER_CONFIG.find((t) => totalPoints >= t.minPoints && bookingCount >= t.minBookings) ??
    TIER_CONFIG[TIER_CONFIG.length - 1]
  );
}

function nextTierConfig(current: TierConfig): TierConfig | null {
  const idx = TIER_CONFIG.findIndex((t) => t.tier === current.tier);
  return idx > 0 ? TIER_CONFIG[idx - 1] : null;
}

export async function getUserLoyalty(userId: string) {
  let loyalty = await prisma.userLoyalty.findUnique({
    where: { userId },
    include: { loyaltyHistory: { orderBy: { createdAt: "desc" }, take: 10 } },
  });
  if (!loyalty) {
    loyalty = await prisma.userLoyalty.create({
      data: { userId },
      include: { loyaltyHistory: { orderBy: { createdAt: "desc" }, take: 10 } },
    });
  }
  const tierCfg = calculateTierForStats(loyalty.totalPoints, loyalty.bookingCount);
  const nextTier = nextTierConfig(tierCfg);
  const pointsToNextTier = nextTier ? Math.max(0, nextTier.minPoints - loyalty.totalPoints) : 0;
  if (loyalty.currentTier !== tierCfg.tier || loyalty.discountPercent !== tierCfg.discount) {
    await prisma.userLoyalty.update({
      where: { userId },
      data: {
        currentTier: tierCfg.tier,
        discountPercent: tierCfg.discount,
        nextRewardPoints: pointsToNextTier,
      },
    });
  }
  return {
    ...loyalty,
    currentTier: tierCfg.tier,
    discountPercent: tierCfg.discount,
    nextRewardPoints: pointsToNextTier,
    tierLabel: tierCfg.label,
    nextTierLabel: nextTier?.label ?? null,
  };
}

export async function addLoyaltyPoints(
  userId: string,
  action: string,
  customPoints?: number,
  reason?: string
) {
  const points = customPoints ?? ACTION_POINTS[action] ?? 0;
  if (points <= 0) return null;
  let loyalty = await prisma.userLoyalty.findUnique({ where: { userId } });
  if (!loyalty) {
    loyalty = await prisma.userLoyalty.create({ data: { userId } });
  }
  const tierBefore = loyalty.currentTier as LoyaltyTier;
  const pointsBefore = loyalty.totalPoints;
  const pointsAfter = pointsBefore + points;
  const bookingCount = action === "BOOKING" ? loyalty.bookingCount + 1 : loyalty.bookingCount;
  const tierCfg = calculateTierForStats(pointsAfter, bookingCount);
  const tierAfter = tierCfg.tier;
  const nextTier = nextTierConfig(tierCfg);
  const pointsToNextTier = nextTier ? Math.max(0, nextTier.minPoints - pointsAfter) : 0;
  const [updated] = await prisma.$transaction([
    prisma.userLoyalty.update({
      where: { userId },
      data: {
        totalPoints: pointsAfter,
        currentTier: tierAfter,
        discountPercent: tierCfg.discount,
        nextRewardPoints: pointsToNextTier,
        bookingCount,
        ...(tierAfter !== tierBefore ? { tierSinceTrigger: new Date() } : {}),
      },
    }),
    prisma.loyaltyHistory.create({
      data: {
        userId,
        userLoyaltyId: loyalty.id,
        action,
        pointsAdded: points,
        pointsBefore,
        pointsAfter,
        tierBefore,
        tierAfter,
        reason: reason ?? `${action} — +${points} puan`,
      },
    }),
  ]);
  if (tierAfter !== tierBefore) {
    log("info", "LOYALTY_TIER_UPGRADE", { details: { userId, from: tierBefore, to: tierAfter } });
  }
  return updated;
}
