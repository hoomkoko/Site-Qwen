/**
 * scripts/migrate-options.ts
 *
 * One-time migration: reads existing tour.addons JSON arrays that contain
 * option-like objects and inserts them as structured TourOption rows.
 *
 * Run with:
 *   npx tsx scripts/migrate-options.ts
 *
 * Safe to run multiple times — skips tours that already have TourOption rows.
 */

import { PrismaClient } from '../src/generated/prisma';

const prisma = new PrismaClient();

interface LegacyOption {
  label?: string;
  title?: string;
  description?: string;
  price?: number;
  pricingType?: string;
  isPopular?: boolean;
  greetingLang?: string;
  meetingPoint?: string;
  cancellationHrs?: number;
  reserveNowPay?: boolean;
  sortOrder?: number;
  originalPrice?: number;
  discountPct?: number;
}

function isOptionArray(value: unknown): value is LegacyOption[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  const first = value[0] as Record<string, unknown>;
  return (
    typeof first === 'object' &&
    first !== null &&
    ('price' in first || 'label' in first || 'title' in first)
  );
}

async function main() {
  console.log('🔍 Scanning tours for legacy options…');

  const tours = await prisma.tour.findMany({
    select: { id: true, title: true, price: true, addons: true },
  });

  let migrated = 0;
  let skipped = 0;
  let noOptions = 0;

  for (const tour of tours) {
    // Skip if TourOption rows already exist for this tour
    const existing = await prisma.tourOption.count({ where: { tourId: tour.id } });
    if (existing > 0) {
      skipped++;
      continue;
    }

    // Check if addons contains option-like objects
    const raw = tour.addons;
    if (!isOptionArray(raw)) {
      noOptions++;
      continue;
    }

    const options = raw as LegacyOption[];

    await prisma.$transaction(
      options.map((opt, idx) =>
        prisma.tourOption.create({
          data: {
            tourId:          tour.id,
            title:           opt.title ?? opt.label ?? `Option ${idx + 1}`,
            description:     opt.description ?? null,
            price:           typeof opt.price === 'number' ? opt.price : tour.price,
            originalPrice:   opt.originalPrice ?? null,
            discountPct:     opt.discountPct ?? null,
            pricingType:     opt.pricingType ?? 'PER_PERSON',
            isPopular:       opt.isPopular ?? idx === 0,
            greetingLang:    opt.greetingLang ?? null,
            meetingPoint:    opt.meetingPoint ?? null,
            cancellationHrs: opt.cancellationHrs ?? null,
            reserveNowPay:   opt.reserveNowPay ?? true,
            sortOrder:       opt.sortOrder ?? idx,
            status:          'active',
          },
        })
      )
    );

    console.log(`  ✅ "${tour.title}" — migrated ${options.length} option(s)`);
    migrated++;
  }

  console.log(`\nDone.`);
  console.log(`  Tours migrated : ${migrated}`);
  console.log(`  Already had rows (skipped) : ${skipped}`);
  console.log(`  No option data found       : ${noOptions}`);
}

main()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
