-- AlterTable
ALTER TABLE "Review" ADD COLUMN     "language" TEXT;

-- AlterTable
ALTER TABLE "Tour" ADD COLUMN     "comboDiscount" DOUBLE PRECISION,
ADD COLUMN     "isGroupPackage" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "packageTourIds" TEXT[];

-- CreateTable
CREATE TABLE "ExchangeRate" (
    "id" TEXT NOT NULL DEFAULT 'current',
    "base" TEXT NOT NULL DEFAULT 'EUR',
    "rates" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExchangeRate_pkey" PRIMARY KEY ("id")
);
