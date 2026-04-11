// scripts/repair-slots.ts
// One-time idempotent script to repair inconsistent bookedSlots in TourAvailability.
// Run: npx tsx scripts/repair-slots.ts

import { PrismaClient } from '../src/generated/prisma';

const prisma = new PrismaClient();

async function repairSlots() {
  console.log('Slot repair script starting...\n');

  // 1) Calculate expected bookedSlots from PAID bookings
  const expected = await prisma.$queryRaw<
    Array<{ tourId: string; date: Date; expectedSlots: bigint }>
  >`
    SELECT "tourId", "bookingDate" as date,
           SUM("adultCount" + "childCount" + "infantCount") as "expectedSlots"
    FROM "Booking"
    WHERE "status" = 'PAID' AND "bookingDate" IS NOT NULL
    GROUP BY "tourId", "bookingDate"
  `;

  let fixed = 0;
  let correct = 0;

  for (const row of expected) {
    const exp = Number(row.expectedSlots);
    const avail = await prisma.tourAvailability.findUnique({
      where: { tourId_date: { tourId: row.tourId, date: row.date } },
    });

    if (!avail) {
      const tour = await prisma.tour.findUnique({
        where: { id: row.tourId },
        select: { capacity: true },
      });
      await prisma.tourAvailability.create({
        data: {
          tourId: row.tourId,
          date: row.date,
          totalSlots: tour?.capacity ?? 20,
          bookedSlots: exp,
        },
      });
      console.log(
        `  CREATED: ${row.tourId} @ ${row.date.toISOString().split('T')[0]} -> bookedSlots: ${exp}`
      );
      fixed++;
    } else if (avail.bookedSlots !== exp) {
      console.log(
        `  FIXED: ${row.tourId} @ ${row.date.toISOString().split('T')[0]} -> ${avail.bookedSlots} => ${exp}`
      );
      await prisma.tourAvailability.update({
        where: { tourId_date: { tourId: row.tourId, date: row.date } },
        data: { bookedSlots: exp },
      });
      fixed++;
    } else {
      correct++;
    }
  }

  // 2) Clean orphan slots (bookedSlots > 0 but no PAID bookings exist for that date)
  const orphanSlots = await prisma.$queryRaw<
    Array<{ tourId: string; date: Date; bookedSlots: number }>
  >`
    SELECT ta."tourId", ta."date", ta."bookedSlots"
    FROM "TourAvailability" ta
    WHERE ta."bookedSlots" > 0
    AND NOT EXISTS (
      SELECT 1 FROM "Booking" b
      WHERE b."tourId" = ta."tourId"
        AND b."bookingDate" = ta."date"
        AND b."status" = 'PAID'
    )
  `;

  for (const orphan of orphanSlots) {
    console.log(
      `  ORPHAN CLEANUP: ${orphan.tourId} @ ${orphan.date.toISOString().split('T')[0]} -> bookedSlots: ${orphan.bookedSlots} => 0`
    );
    await prisma.tourAvailability.update({
      where: { tourId_date: { tourId: orphan.tourId, date: orphan.date } },
      data: { bookedSlots: 0 },
    });
    fixed++;
  }

  console.log(`\nDone: ${fixed} fixed, ${correct} already correct.`);
  await prisma.$disconnect();
}

repairSlots().catch((err) => {
  console.error('Script error:', err);
  process.exit(1);
});
