/**
 * Strict TourOption backfill.
 *
 * This script scans legacy tour.addons JSON and only migrates tours whose
 * legacy data is clearly option-shaped. Ambiguous tours are reported and
 * skipped for manual review.
 *
 * Usage:
 *   npx tsx scripts/migrate-options.ts
 *   npx tsx scripts/migrate-options.ts --apply
 *   npx tsx scripts/migrate-options.ts --apply --clear-legacy-addons
 *   npx tsx scripts/migrate-options.ts --tour=<tourId> --apply
 */

import 'dotenv/config';
import { Prisma } from '../src/generated/prisma';
import { prisma } from '../src/lib/prisma';

let usedDb = false;

const ALLOWED_PRICING_TYPES = new Set(['PER_PERSON', 'PER_GROUP', 'PER_HOUR']);
const OPTION_KEYS = new Set([
  'label',
  'title',
  'description',
  'price',
  'pricingType',
  'isPopular',
  'greetingLang',
  'meetingPoint',
  'cancellationHrs',
  'reserveNowPay',
  'sortOrder',
  'originalPrice',
  'discountPct',
]);
const ADDON_ONLY_KEYS = new Set(['perPerson']);
const EXPLICIT_OPTION_KEYS = [
  'title',
  'description',
  'pricingType',
  'isPopular',
  'greetingLang',
  'meetingPoint',
  'cancellationHrs',
  'reserveNowPay',
  'sortOrder',
  'originalPrice',
  'discountPct',
] as const;

type CliOptions = {
  apply: boolean;
  clearLegacyAddons: boolean;
  tourId?: string;
  help: boolean;
};

type ScanStatus = 'ready' | 'ambiguous' | 'already_migrated' | 'no_legacy_data';

interface NormalizedLegacyOption {
  title: string;
  description: string | null;
  price: number;
  originalPrice: number | null;
  discountPct: number | null;
  pricingType: string;
  isPopular: boolean;
  greetingLang: string | null;
  meetingPoint: string | null;
  cancellationHrs: number | null;
  reserveNowPay: boolean;
  sortOrder: number;
  status: string;
}

interface ScanResult {
  status: ScanStatus;
  reasons: string[];
  options: NormalizedLegacyOption[];
}

function parseArgs(argv: string[]): CliOptions {
  const parsed: CliOptions = {
    apply: false,
    clearLegacyAddons: false,
    help: false,
  };

  for (const arg of argv) {
    if (arg === '--apply') parsed.apply = true;
    else if (arg === '--clear-legacy-addons') parsed.clearLegacyAddons = true;
    else if (arg === '--help' || arg === '-h') parsed.help = true;
    else if (arg.startsWith('--tour=')) parsed.tourId = arg.slice('--tour='.length).trim();
  }

  return parsed;
}

function printUsage() {
  console.log('Strict TourOption backfill');
  console.log('');
  console.log('Usage:');
  console.log('  npx tsx scripts/migrate-options.ts');
  console.log('  npx tsx scripts/migrate-options.ts --apply');
  console.log('  npx tsx scripts/migrate-options.ts --apply --clear-legacy-addons');
  console.log('  npx tsx scripts/migrate-options.ts --tour=<tourId> --apply');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function readInt(value: unknown): number | null {
  const parsed = readNumber(value);
  return parsed === null ? null : Math.trunc(parsed);
}

function readBoolean(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return null;
}

function hasMeaningfulValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'boolean') return true;
  return false;
}

function analyzeLegacyAddons(raw: Prisma.JsonValue | null): ScanResult {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { status: 'no_legacy_data', reasons: [], options: [] };
  }

  const reasons = new Set<string>();
  const options: NormalizedLegacyOption[] = [];
  let explicitSignalCount = 0;

  raw.forEach((item, idx) => {
    if (!isRecord(item)) {
      reasons.add(`Item ${idx + 1} is not an object.`);
      return;
    }

    const keys = Object.keys(item);
    const unknownKeys = keys.filter((key) => !OPTION_KEYS.has(key) && !ADDON_ONLY_KEYS.has(key));
    if (unknownKeys.length > 0) {
      reasons.add(`Item ${idx + 1} has unsupported keys: ${unknownKeys.join(', ')}.`);
    }

    if ('perPerson' in item) {
      reasons.add(
        `Item ${idx + 1} includes perPerson, which looks like an add-on extra instead of a tour option.`
      );
    }

    const title = readString(item.title) ?? readString(item.label);
    if (!title) {
      reasons.add(`Item ${idx + 1} is missing a non-empty title or label.`);
    }

    const price = readNumber(item.price);
    if (price === null || price < 0) {
      reasons.add(`Item ${idx + 1} is missing a valid non-negative price.`);
    }

    const originalPrice = readNumber(item.originalPrice);
    if (originalPrice !== null && originalPrice < 0) {
      reasons.add(`Item ${idx + 1} has an invalid originalPrice.`);
    }

    const discountPct = readInt(item.discountPct);
    if (discountPct !== null && (discountPct < 0 || discountPct > 100)) {
      reasons.add(`Item ${idx + 1} has discountPct outside the 0-100 range.`);
    }

    const cancellationHrs = readInt(item.cancellationHrs);
    if (cancellationHrs !== null && cancellationHrs < 0) {
      reasons.add(`Item ${idx + 1} has a negative cancellationHrs value.`);
    }

    const sortOrder = readInt(item.sortOrder);
    if (sortOrder !== null && sortOrder < 0) {
      reasons.add(`Item ${idx + 1} has a negative sortOrder.`);
    }

    const pricingTypeRaw = readString(item.pricingType);
    if (pricingTypeRaw && !ALLOWED_PRICING_TYPES.has(pricingTypeRaw)) {
      reasons.add(`Item ${idx + 1} has unsupported pricingType "${pricingTypeRaw}".`);
    }

    const isPopular = readBoolean(item.isPopular);
    if (item.isPopular !== undefined && isPopular === null) {
      reasons.add(`Item ${idx + 1} has an invalid isPopular value.`);
    }

    const reserveNowPay = readBoolean(item.reserveNowPay);
    if (item.reserveNowPay !== undefined && reserveNowPay === null) {
      reasons.add(`Item ${idx + 1} has an invalid reserveNowPay value.`);
    }

    const itemSignals = EXPLICIT_OPTION_KEYS.filter((key) => hasMeaningfulValue(item[key]));
    if (itemSignals.length > 0) explicitSignalCount++;

    if (!title || price === null || price < 0) return;

    options.push({
      title,
      description: readString(item.description),
      price,
      originalPrice,
      discountPct,
      pricingType: pricingTypeRaw ?? 'PER_PERSON',
      isPopular: isPopular ?? idx === 0,
      greetingLang: readString(item.greetingLang),
      meetingPoint: readString(item.meetingPoint),
      cancellationHrs,
      reserveNowPay: reserveNowPay ?? true,
      sortOrder: sortOrder ?? idx,
      status: 'active',
    });
  });

  if (reasons.size > 0) {
    return { status: 'ambiguous', reasons: [...reasons], options: [] };
  }

  if (options.length === 0) {
    return { status: 'no_legacy_data', reasons: [], options: [] };
  }

  if (explicitSignalCount === 0) {
    return {
      status: 'ambiguous',
      reasons: [
        'Entries only use generic label/price-style fields, so they could be extras instead of tour options.',
      ],
      options: [],
    };
  }

  return { status: 'ready', reasons: [], options };
}

async function main() {
  const cli = parseArgs(process.argv.slice(2));
  if (cli.help) {
    printUsage();
    return;
  }

  if (cli.clearLegacyAddons && !cli.apply) {
    console.error('--clear-legacy-addons can only be used together with --apply.');
    process.exit(1);
  }

  console.log(
    `Scanning tours for strict TourOption migration (${cli.apply ? 'apply' : 'dry-run'} mode)...`
  );

  usedDb = true;
  const tours = await prisma.tour.findMany({
    where: cli.tourId ? { id: cli.tourId } : undefined,
    select: {
      id: true,
      title: true,
      price: true,
      addons: true,
      tourOptions: { select: { id: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  if (tours.length === 0) {
    console.log('No matching tours found.');
    return;
  }

  let alreadyMigrated = 0;
  let noLegacyData = 0;
  let ready = 0;
  let migrated = 0;
  const ambiguous: Array<{ id: string; title: string; reasons: string[] }> = [];

  for (const tour of tours) {
    if (tour.tourOptions.length > 0) {
      alreadyMigrated++;
      continue;
    }

    const scan = analyzeLegacyAddons(tour.addons as Prisma.JsonValue | null);

    if (scan.status === 'no_legacy_data') {
      noLegacyData++;
      continue;
    }

    if (scan.status === 'ambiguous') {
      ambiguous.push({ id: tour.id, title: tour.title, reasons: scan.reasons });
      continue;
    }

    ready++;

    if (!cli.apply) continue;

    await prisma.$transaction(async (tx) => {
      for (const option of scan.options) {
        await tx.tourOption.create({
          data: {
            tourId: tour.id,
            ...option,
          },
        });
      }

      if (cli.clearLegacyAddons) {
        await tx.tour.update({
          where: { id: tour.id },
          data: { addons: Prisma.DbNull },
        });
      }
    });

    migrated++;
    console.log(`Migrated "${tour.title}" (${scan.options.length} option(s)).`);
  }

  console.log('');
  console.log('Summary');
  console.log(`  Tours scanned            : ${tours.length}`);
  console.log(`  Already had TourOptions  : ${alreadyMigrated}`);
  console.log(`  No legacy data           : ${noLegacyData}`);
  console.log(`  Ambiguous (manual review): ${ambiguous.length}`);
  console.log(`  Eligible                 : ${ready}`);
  if (cli.apply) {
    console.log(`  Migrated                 : ${migrated}`);
    console.log(`  Cleared legacy addons    : ${cli.clearLegacyAddons ? 'yes' : 'no'}`);
  }

  if (ambiguous.length > 0) {
    console.log('');
    console.log('Ambiguous tours');
    ambiguous.forEach((tour) => {
      console.log(`- ${tour.title} (${tour.id})`);
      tour.reasons.forEach((reason) => console.log(`  * ${reason}`));
    });
  }

  if (!cli.apply && ready > 0) {
    console.log('');
    console.log('Dry run only. Re-run with --apply to migrate the eligible tours.');
  }
}

main()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    if (usedDb) {
      await prisma.$disconnect();
    }
  });
