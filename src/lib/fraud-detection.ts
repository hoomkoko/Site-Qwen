import { prisma } from "@/lib/prisma";
import { FraudAction } from "@/generated/prisma";
import { log } from "@/lib/logger";

export interface FraudRiskInput {
  ip: string;
  userId?: string;
  sessionId?: string;
  amount?: number;
  promoCode?: string;
  paymentId?: string;
}

export interface FraudRiskResult {
  riskScore: number;
  blocked: boolean;   // riskScore >= 60
  flagged: boolean;   // riskScore >= 30 && < 60
  reasons: string[];
  action: FraudAction;
}

const VELOCITY_WINDOW_MINUTES = 60;
const BLOCK_THRESHOLD = 60;
const FLAG_THRESHOLD = 30;

export async function analyzeFraudRisk(input: FraudRiskInput): Promise<FraudRiskResult> {
  const { ip, userId, sessionId, amount, promoCode, paymentId } = input;

  let riskScore = 0;
  const reasons: string[] = [];
  const now = new Date();

  // Rule 1: IP velocity — many payment attempts from same IP in last hour (+30)
  const ipVelocityCutoff = new Date(now.getTime() - VELOCITY_WINDOW_MINUTES * 60 * 1000);
  const ipAttempts = await prisma.fraudEvent.count({
    where: {
      ip,
      action: FraudAction.PAYMENT_ATTEMPT,
      createdAt: { gte: ipVelocityCutoff },
    },
  });
  if (ipAttempts >= 5) {
    riskScore += 30;
    reasons.push(`High IP velocity: ${ipAttempts} attempts in last hour`);
  }

  // Rule 2: User velocity — same user submitting many payments in last 24h (+25)
  if (userId) {
    const userCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const userAttempts = await prisma.fraudEvent.count({
      where: {
        userId,
        action: FraudAction.PAYMENT_ATTEMPT,
        createdAt: { gte: userCutoff },
      },
    });
    if (userAttempts >= 10) {
      riskScore += 25;
      reasons.push(`High user payment velocity: ${userAttempts} attempts in 24h`);
    }
  }

  // Rule 3: Promo code abuse — same IP trying many promo codes (+20)
  if (promoCode) {
    const promoCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const promoIpAttempts = await prisma.fraudEvent.count({
      where: {
        ip,
        action: FraudAction.PROMO_ABUSE,
        createdAt: { gte: promoCutoff },
      },
    });
    // Also check if same user has tried multiple promo codes
    const promoUserAttempts = userId
      ? await prisma.fraudEvent.count({
          where: {
            userId,
            action: FraudAction.PROMO_ABUSE,
            createdAt: { gte: promoCutoff },
          },
        })
      : 0;

    if (promoIpAttempts >= 3 || promoUserAttempts >= 5) {
      riskScore += 20;
      reasons.push("Potential promo code abuse detected");
    }
  }

  // Rule 4: High amount threshold (+15 for amounts over 5000 TRY without user account)
  if (amount && amount > 5000 && !userId) {
    riskScore += 15;
    reasons.push(`High-value guest transaction: ${amount} TRY`);
  }

  // Rule 5: Time anomaly — payment between 02:00–05:00 local server time (+10)
  const hour = now.getUTCHours(); // server UTC; adjust as needed
  if (hour >= 2 && hour < 5) {
    riskScore += 10;
    reasons.push("Unusual transaction time (02:00–05:00 UTC)");
  }

  const blocked = riskScore >= BLOCK_THRESHOLD;
  const flagged = !blocked && riskScore >= FLAG_THRESHOLD;

  // Determine action type for the log record
  let action: FraudAction = FraudAction.PAYMENT_ATTEMPT;
  if (riskScore >= BLOCK_THRESHOLD) {
    action = FraudAction.VELOCITY_EXCEEDED;
  } else if (promoCode && reasons.some((r) => r.includes("promo"))) {
    action = FraudAction.PROMO_ABUSE;
  }

  // Always log the fraud event
  try {
    await prisma.fraudEvent.create({
      data: {
        ip,
        userId: userId ?? null,
        sessionId: sessionId ?? null,
        action,
        riskScore,
        reasons,
        blocked,
        paymentId: paymentId ?? null,
        metadata: { amount: amount ?? null, promoCode: promoCode ?? null },
      },
    });
  } catch (err) {
    log("error", "FRAUD_EVENT_LOG_FAILED", { details: { error: String(err), ip } });
  }

  if (blocked) {
    log("warn", "FRAUD_BLOCKED", { userId, details: { ip, riskScore, reasons } });
  } else if (flagged) {
    log("warn", "FRAUD_FLAGGED", { userId, details: { ip, riskScore, reasons } });
  }

  return { riskScore, blocked, flagged, reasons, action };
}
