export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-utils";

// GET /api/gift-cards/[code] — public balance check by code
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;

  const giftCard = await prisma.giftCard.findUnique({
    where: { code: code.toUpperCase() },
    select: {
      code: true,
      balance: true,
      initialAmount: true,
      currency: true,
      status: true,
      expiresAt: true,
    },
  });

  if (!giftCard) return errorResponse("Hediye kartı bulunamadı", 404);

  const now = new Date();
  const valid =
    giftCard.status === "ACTIVE" &&
    giftCard.balance > 0 &&
    giftCard.expiresAt > now;

  return successResponse({
    valid,
    balance: giftCard.balance,
    initialAmount: giftCard.initialAmount,
    currency: giftCard.currency,
    status: giftCard.status,
    expiresAt: giftCard.expiresAt,
  });
}
