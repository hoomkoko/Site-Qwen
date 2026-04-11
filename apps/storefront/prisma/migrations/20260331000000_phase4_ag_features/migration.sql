-- Phase 4 AG Features Migration
-- AG-1: Cart reminder fields
-- AG-3: Dynamic Pricing (PricingRule)
-- AG-4: Referral Program
-- AG-5: Gift Cards
-- AG-6: A/B Testing (FeatureFlag + ExperimentResult)
-- AG-7: Fraud Detection (FraudEvent)

-- =============================================
-- AG-1: Add reminder tracking to CartItem
-- =============================================
ALTER TABLE "CartItem" ADD COLUMN "reminderCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "CartItem" ADD COLUMN "lastReminderAt" TIMESTAMP(3);

-- =============================================
-- AG-3: Dynamic Pricing
-- =============================================
CREATE TYPE "PricingRuleType" AS ENUM ('SURGE', 'EARLY_BIRD', 'LAST_MINUTE', 'SEASONAL', 'GROUP');

CREATE TABLE "PricingRule" (
    "id" TEXT NOT NULL,
    "tourId" TEXT,
    "type" "PricingRuleType" NOT NULL,
    "name" TEXT NOT NULL,
    "multiplier" DOUBLE PRECISION NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "minDaysBefore" INTEGER,
    "maxDaysBefore" INTEGER,
    "minOccupancy" DOUBLE PRECISION,
    "minGroupSize" INTEGER,
    "maxGroupSize" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PricingRule_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PricingRule_tourId_isActive_idx" ON "PricingRule"("tourId", "isActive");
CREATE INDEX "PricingRule_type_isActive_idx" ON "PricingRule"("type", "isActive");

ALTER TABLE "PricingRule" ADD CONSTRAINT "PricingRule_tourId_fkey" FOREIGN KEY ("tourId") REFERENCES "Tour"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =============================================
-- AG-4: Referral Program
-- =============================================
CREATE TYPE "ReferralStatus" AS ENUM ('PENDING', 'COMPLETED', 'EXPIRED');

ALTER TABLE "User" ADD COLUMN "referralCode" TEXT;
CREATE UNIQUE INDEX "User_referralCode_key" ON "User"("referralCode");

CREATE TABLE "Referral" (
    "id" TEXT NOT NULL,
    "referrerId" TEXT NOT NULL,
    "referredId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "rewardAmount" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "referrerPaid" BOOLEAN NOT NULL DEFAULT false,
    "referredPaid" BOOLEAN NOT NULL DEFAULT false,
    "status" "ReferralStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "Referral_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Referral_referredId_key" ON "Referral"("referredId");
CREATE INDEX "Referral_referrerId_idx" ON "Referral"("referrerId");
CREATE INDEX "Referral_code_idx" ON "Referral"("code");

ALTER TABLE "Referral" ADD CONSTRAINT "Referral_referrerId_fkey" FOREIGN KEY ("referrerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_referredId_fkey" FOREIGN KEY ("referredId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- =============================================
-- AG-5: Gift Cards
-- =============================================
CREATE TYPE "GiftCardStatus" AS ENUM ('ACTIVE', 'FULLY_USED', 'EXPIRED', 'CANCELLED');

CREATE TABLE "GiftCard" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "initialAmount" DOUBLE PRECISION NOT NULL,
    "balance" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "purchasedById" TEXT,
    "purchasedByEmail" TEXT NOT NULL,
    "recipientEmail" TEXT NOT NULL,
    "recipientName" TEXT,
    "personalMessage" TEXT,
    "redeemedById" TEXT,
    "status" "GiftCardStatus" NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "redeemedAt" TIMESTAMP(3),

    CONSTRAINT "GiftCard_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "GiftCard_code_key" ON "GiftCard"("code");
CREATE INDEX "GiftCard_code_idx" ON "GiftCard"("code");
CREATE INDEX "GiftCard_purchasedById_idx" ON "GiftCard"("purchasedById");
CREATE INDEX "GiftCard_redeemedById_idx" ON "GiftCard"("redeemedById");
CREATE INDEX "GiftCard_status_idx" ON "GiftCard"("status");

ALTER TABLE "GiftCard" ADD CONSTRAINT "GiftCard_purchasedById_fkey" FOREIGN KEY ("purchasedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "GiftCard" ADD CONSTRAINT "GiftCard_redeemedById_fkey" FOREIGN KEY ("redeemedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- =============================================
-- AG-6: A/B Testing
-- =============================================
CREATE TABLE "FeatureFlag" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "variants" JSONB NOT NULL,
    "allocation" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "targetAudience" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FeatureFlag_key_key" ON "FeatureFlag"("key");

CREATE TABLE "ExperimentResult" (
    "id" TEXT NOT NULL,
    "flagId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "variant" TEXT NOT NULL,
    "converted" BOOLEAN NOT NULL DEFAULT false,
    "convertedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExperimentResult_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExperimentResult_flagId_visitorId_key" ON "ExperimentResult"("flagId", "visitorId");
CREATE INDEX "ExperimentResult_flagId_variant_idx" ON "ExperimentResult"("flagId", "variant");
CREATE INDEX "ExperimentResult_createdAt_idx" ON "ExperimentResult"("createdAt");

ALTER TABLE "ExperimentResult" ADD CONSTRAINT "ExperimentResult_flagId_fkey" FOREIGN KEY ("flagId") REFERENCES "FeatureFlag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =============================================
-- AG-7: Fraud Detection
-- =============================================
CREATE TYPE "FraudAction" AS ENUM ('PAYMENT_ATTEMPT', 'CARD_CHECK', 'PROMO_ABUSE', 'VELOCITY_EXCEEDED', 'SUSPICIOUS_BOOKING');

CREATE TABLE "FraudEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "sessionId" TEXT,
    "ip" TEXT NOT NULL,
    "action" "FraudAction" NOT NULL,
    "riskScore" INTEGER NOT NULL,
    "reasons" TEXT[],
    "blocked" BOOLEAN NOT NULL DEFAULT false,
    "paymentId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FraudEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FraudEvent_ip_idx" ON "FraudEvent"("ip");
CREATE INDEX "FraudEvent_userId_idx" ON "FraudEvent"("userId");
CREATE INDEX "FraudEvent_createdAt_idx" ON "FraudEvent"("createdAt");
