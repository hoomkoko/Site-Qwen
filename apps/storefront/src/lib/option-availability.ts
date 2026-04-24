import { Prisma, type PrismaClient } from '@/generated/prisma';
import { hiddenTourOptionStatuses, isSellableTourOptionStatus } from '@sealand/catalog-types';

type PrismaScope = PrismaClient | Prisma.TransactionClient;
type WeekdayCode = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU';

export type AvailabilityStatus = 'available' | 'limited' | 'soldout' | 'blocked';

interface OptionAvailabilitySource {
  id: string;
  title: string;
  status: string;
  isDefault?: boolean;
  isPopular?: boolean;
  sortOrder?: number;
  timeSlots: string[];
  availabilityNote: string | null;
  scheduleRules: Prisma.JsonValue | null;
  capacityRules: Prisma.JsonValue | null;
}

export interface OptionAvailabilitySnapshot {
  optionId: string;
  title: string;
  status: AvailabilityStatus;
  availableSlots: number;
  totalSlots: number;
  bookedSlots: number;
  heldSlots: number;
  isBlocked: boolean;
  note: string | null;
}

export interface TourAvailabilitySnapshot {
  date: string;
  totalSlots: number;
  bookedSlots: number;
  heldSlots: number;
  availableSlots: number;
  isBlocked: boolean;
  note: string | null;
  status: AvailabilityStatus;
  options: OptionAvailabilitySnapshot[];
}

export interface TourAvailabilityResponse {
  tourId: string;
  tourCapacity: number;
  from: string;
  to: string;
  availability: TourAvailabilitySnapshot[];
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((entry) => asRecord(entry))
        .filter((entry): entry is Record<string, unknown> => Boolean(entry))
    : [];
}

function asString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asNumber(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function toDateKey(value: Date | string) {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  return new Date(value).toISOString().slice(0, 10);
}

function toUtcDate(value: Date | string) {
  const key = toDateKey(value);
  return new Date(`${key}T00:00:00.000Z`);
}

function addDays(value: Date, amount: number) {
  const next = new Date(value.getTime());
  next.setUTCDate(next.getUTCDate() + amount);
  return next;
}

function normalizeWeekdayCodes(value: unknown): WeekdayCode[] {
  const rawValues = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(/[\s,]+/)
      : [];

  const normalized = rawValues
    .map((entry) => asString(entry)?.replace(/\./g, '').toUpperCase() ?? null)
    .map((entry) => {
      if (!entry) return null;
      if (entry === 'MO' || entry.startsWith('MON')) return 'MO';
      if (entry === 'TU' || entry === 'TUE' || entry.startsWith('TUES')) return 'TU';
      if (entry === 'WE' || entry.startsWith('WED')) return 'WE';
      if (entry === 'TH' || entry === 'THU' || entry === 'THUR' || entry.startsWith('THURS'))
        return 'TH';
      if (entry === 'FR' || entry.startsWith('FRI')) return 'FR';
      if (entry === 'SA' || entry.startsWith('SAT')) return 'SA';
      if (entry === 'SU' || entry.startsWith('SUN')) return 'SU';
      return null;
    })
    .filter((entry): entry is WeekdayCode => Boolean(entry));

  return [...new Set(normalized)];
}

function weekdayCodeForDate(dateKey: string): WeekdayCode {
  return ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][toUtcDate(dateKey).getUTCDay()] as WeekdayCode;
}

function isDateWithinRange(dateKey: string, startDate: string | null, endDate: string | null) {
  if (startDate && dateKey < startDate) return false;
  if (endDate && dateKey > endDate) return false;
  return true;
}

function matchesRecurrence(dateKey: string, recurrence: Record<string, unknown> | null) {
  if (!recurrence) {
    return null;
  }

  const frequency = asString(recurrence.frequency) ?? 'manual';
  const interval = Math.max(1, asNumber(recurrence.interval) ?? 1);
  const startDate = asString(recurrence.startDate);
  const endDate = asString(recurrence.endDate);
  const daysOfWeek = normalizeWeekdayCodes(recurrence.daysOfWeek);

  if (!isDateWithinRange(dateKey, startDate, endDate)) {
    return false;
  }

  if (frequency === 'selected_days') {
    return daysOfWeek.length === 0 || daysOfWeek.includes(weekdayCodeForDate(dateKey));
  }

  if (frequency === 'weekly') {
    if (daysOfWeek.length > 0 && !daysOfWeek.includes(weekdayCodeForDate(dateKey))) {
      return false;
    }

    if (!startDate) {
      return true;
    }

    const diffDays = Math.floor(
      (toUtcDate(dateKey).getTime() - toUtcDate(startDate).getTime()) / 86400000
    );
    if (diffDays < 0) {
      return false;
    }
    return Math.floor(diffDays / 7) % interval === 0;
  }

  if (frequency === 'daily') {
    if (!startDate) {
      return true;
    }

    const diffDays = Math.floor(
      (toUtcDate(dateKey).getTime() - toUtcDate(startDate).getTime()) / 86400000
    );
    if (diffDays < 0) {
      return false;
    }
    return diffDays % interval === 0;
  }

  return true;
}

function hasBlackout(dateKey: string, scheduleRules: Record<string, unknown> | null) {
  const blackoutDates = asRecordArray(scheduleRules?.blackoutDates);

  return blackoutDates.some((blackout) => {
    const startDate = asString(blackout.startDate);
    const endDate = asString(blackout.endDate) ?? startDate;

    if (!startDate) {
      return false;
    }

    return isDateWithinRange(dateKey, startDate, endDate);
  });
}

function matchesOperatingWindows(dateKey: string, scheduleRules: Record<string, unknown> | null) {
  const operatingWindows = asRecordArray(scheduleRules?.operatingWindows);

  if (operatingWindows.length === 0) {
    return null;
  }

  const dayCode = weekdayCodeForDate(dateKey);
  return operatingWindows.some((window) => {
    const daysOfWeek = normalizeWeekdayCodes(window.daysOfWeek);
    return daysOfWeek.length === 0 || daysOfWeek.includes(dayCode);
  });
}

function hasScheduleSignals(
  option: OptionAvailabilitySource,
  scheduleRules: Record<string, unknown> | null
) {
  return Boolean(
    asRecord(scheduleRules?.recurrence) ||
    asRecordArray(scheduleRules?.operatingWindows).length > 0 ||
    asRecordArray(scheduleRules?.blackoutDates).length > 0 ||
    option.timeSlots.length > 0
  );
}

function isOptionScheduledOnDate(option: OptionAvailabilitySource, dateKey: string) {
  const scheduleRules = asRecord(option.scheduleRules);

  if (!isSellableTourOptionStatus(option.status)) {
    return { scheduled: false, note: 'Option is inactive.' };
  }

  if (hasBlackout(dateKey, scheduleRules)) {
    return { scheduled: false, note: 'Blackout rule blocks this date.' };
  }

  if (!hasScheduleSignals(option, scheduleRules)) {
    return { scheduled: true, note: null };
  }

  const recurrenceMatch = matchesRecurrence(dateKey, asRecord(scheduleRules?.recurrence));
  const windowMatch = matchesOperatingWindows(dateKey, scheduleRules);
  const scheduled =
    recurrenceMatch !== null && windowMatch !== null
      ? recurrenceMatch && windowMatch
      : recurrenceMatch !== null
        ? recurrenceMatch
        : windowMatch !== null
          ? windowMatch
          : option.timeSlots.length > 0;

  return {
    scheduled,
    note: scheduled ? null : 'Not available for this date.',
  };
}

function deriveOptionCapacity(option: OptionAvailabilitySource, fallbackCapacity: number) {
  const capacityRules = asRecord(option.capacityRules);
  const mode = asString(capacityRules?.mode) ?? 'inherits_tour';
  const maxGuests = asNumber(capacityRules?.maxGuests);

  if (mode === 'inherits_tour' || maxGuests === null) {
    return fallbackCapacity;
  }

  return Math.max(0, maxGuests);
}

function buildReservationMaps(
  reservations: Array<{ date: Date; slots: number; optionId: string | null }>
) {
  const heldByDate = new Map<string, number>();
  const heldByOptionDate = new Map<string, number>();

  reservations.forEach((reservation) => {
    const dateKey = toDateKey(reservation.date);
    heldByDate.set(dateKey, (heldByDate.get(dateKey) ?? 0) + reservation.slots);

    if (reservation.optionId) {
      const optionKey = `${reservation.optionId}:${dateKey}`;
      heldByOptionDate.set(optionKey, (heldByOptionDate.get(optionKey) ?? 0) + reservation.slots);
    }
  });

  return { heldByDate, heldByOptionDate };
}

function optionDateKey(optionId: string, dateKey: string) {
  return `${optionId}:${dateKey}`;
}

function stableAvailabilityStringify(value: unknown): string {
  if (value === undefined) {
    return 'undefined';
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableAvailabilityStringify).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => `${JSON.stringify(key)}:${stableAvailabilityStringify(entry)}`)
      .join(',')}}`;
  }

  return JSON.stringify(value) ?? 'undefined';
}

function optionScheduleDaysKey(scheduleRules: Record<string, unknown> | null) {
  const recurrenceDays = normalizeWeekdayCodes(asRecord(scheduleRules?.recurrence)?.daysOfWeek);
  const windowDays = asRecordArray(scheduleRules?.operatingWindows).flatMap((window) =>
    normalizeWeekdayCodes(window.daysOfWeek)
  );

  return [...new Set([...recurrenceDays, ...windowDays])].sort().join(',');
}

function optionAvailabilityDedupeKey(option: OptionAvailabilitySource) {
  const scheduleRules = asRecord(option.scheduleRules);
  const normalizedTitle = option.title.trim().toLowerCase().replace(/\s+/g, ' ');
  const windowStartTimes = asRecordArray(scheduleRules?.operatingWindows)
    .map((window) => asString(window.startTime))
    .filter((slot): slot is string => Boolean(slot));
  const normalizedSlots = [
    ...new Set(
      [...option.timeSlots, ...windowStartTimes].map((slot) => slot.trim()).filter(Boolean)
    ),
  ]
    .sort()
    .join(',');

  return [
    normalizedTitle,
    normalizedSlots,
    optionScheduleDaysKey(scheduleRules),
    stableAvailabilityStringify(option.capacityRules),
  ].join('|');
}

function optionPriority(option: OptionAvailabilitySource) {
  return (
    (isSellableTourOptionStatus(option.status) ? 100 : 0) +
    (option.isDefault ? 20 : 0) +
    (option.isPopular ? 10 : 0) -
    (option.sortOrder ?? 0) / 1000
  );
}

function dedupeAvailabilityOptions(options: OptionAvailabilitySource[]) {
  const byKey = new Map<string, OptionAvailabilitySource>();

  for (const option of options) {
    const key = optionAvailabilityDedupeKey(option);
    const existing = byKey.get(key);

    if (!existing || optionPriority(option) > optionPriority(existing)) {
      byKey.set(key, option);
    }
  }

  return [...byKey.values()].sort((left, right) => {
    if (left.isDefault && !right.isDefault) return -1;
    if (!left.isDefault && right.isDefault) return 1;
    if (left.isPopular && !right.isPopular) return -1;
    if (!left.isPopular && right.isPopular) return 1;
    return (left.sortOrder ?? 0) - (right.sortOrder ?? 0);
  });
}

async function loadAvailabilityData(
  tx: PrismaScope,
  args: {
    tourId: string;
    fromDate: Date;
    toDate: Date;
    excludeCartItemIds?: string[];
  }
) {
  const { tourId, fromDate, toDate, excludeCartItemIds } = args;

  const tour = await tx.tour.findUnique({
    where: { id: tourId },
    select: {
      id: true,
      capacity: true,
      tourOptions: {
        where: { status: { notIn: [...hiddenTourOptionStatuses] } },
        select: {
          id: true,
          title: true,
          status: true,
          isDefault: true,
          isPopular: true,
          sortOrder: true,
          timeSlots: true,
          availabilityNote: true,
          scheduleRules: true,
          capacityRules: true,
        },
        orderBy: [{ isDefault: 'desc' }, { isPopular: 'desc' }, { sortOrder: 'asc' }],
      },
    },
  });

  if (!tour) {
    return null;
  }

  const [tourAvailability, optionAvailability, reservations] = await Promise.all([
    tx.tourAvailability.findMany({
      where: {
        tourId,
        date: { gte: fromDate, lte: toDate },
      },
    }),
    tx.tourOptionAvailability.findMany({
      where: {
        tourId,
        date: { gte: fromDate, lte: toDate },
      },
    }),
    tx.cartReservation.findMany({
      where: {
        tourId,
        date: { gte: fromDate, lte: toDate },
        expiresAt: { gt: new Date() },
        ...(excludeCartItemIds && excludeCartItemIds.length > 0
          ? { cartItemId: { notIn: excludeCartItemIds } }
          : {}),
      },
      select: {
        date: true,
        slots: true,
        optionId: true,
      },
    }),
  ]);

  return {
    tour: {
      ...tour,
      tourOptions: dedupeAvailabilityOptions(tour.tourOptions),
    },
    tourAvailability,
    optionAvailability,
    reservations,
  };
}

export async function listTourAvailabilityByDate(
  tx: PrismaScope,
  args: {
    tourId: string;
    from: string;
    to: string;
    excludeCartItemIds?: string[];
  }
): Promise<TourAvailabilityResponse | null> {
  const fromDate = toUtcDate(args.from);
  const toDate = toUtcDate(args.to);
  const data = await loadAvailabilityData(tx, {
    tourId: args.tourId,
    fromDate,
    toDate,
    excludeCartItemIds: args.excludeCartItemIds,
  });

  if (!data) {
    return null;
  }

  const tourAvailabilityMap = new Map(
    data.tourAvailability.map((entry) => [toDateKey(entry.date), entry])
  );
  const optionAvailabilityMap = new Map(
    data.optionAvailability.map((entry) => [
      optionDateKey(entry.optionId, toDateKey(entry.date)),
      entry,
    ])
  );
  const { heldByDate, heldByOptionDate } = buildReservationMaps(data.reservations);

  const availability: TourAvailabilitySnapshot[] = [];

  for (let cursor = new Date(fromDate.getTime()); cursor <= toDate; cursor = addDays(cursor, 1)) {
    const dateKey = toDateKey(cursor);
    const tourDay = tourAvailabilityMap.get(dateKey);
    const totalSlots = tourDay?.totalSlots ?? data.tour.capacity;
    const bookedSlots = tourDay?.bookedSlots ?? 0;
    const heldSlots = heldByDate.get(dateKey) ?? 0;
    const isBlocked = tourDay?.isBlocked ?? false;
    const availableSlots = Math.max(0, totalSlots - bookedSlots - heldSlots);
    const status: AvailabilityStatus = isBlocked
      ? 'blocked'
      : availableSlots === 0
        ? 'soldout'
        : availableSlots <= 3
          ? 'limited'
          : 'available';

    const tourRemaining = Math.max(0, totalSlots - bookedSlots - heldSlots);

    const optionSnapshots = data.tour.tourOptions.map((option) => {
      const optionDay = optionAvailabilityMap.get(optionDateKey(option.id, dateKey));
      const optionHeldSlots = heldByOptionDate.get(optionDateKey(option.id, dateKey)) ?? 0;
      const scheduled = isOptionScheduledOnDate(option, dateKey);
      const optionTotalSlots = optionDay?.totalSlots ?? deriveOptionCapacity(option, totalSlots);
      const optionBookedSlots = optionDay?.bookedSlots ?? 0;
      const optionBlocked = optionDay?.isBlocked ?? false;
      const optionRemaining = Math.max(0, optionTotalSlots - optionBookedSlots - optionHeldSlots);
      const optionAvailableSlots =
        isBlocked || !scheduled.scheduled || optionBlocked
          ? 0
          : Math.max(0, Math.min(tourRemaining, optionRemaining));

      const optionStatus: AvailabilityStatus =
        isBlocked || !scheduled.scheduled || optionBlocked
          ? 'blocked'
          : optionAvailableSlots === 0
            ? 'soldout'
            : optionAvailableSlots <= 3
              ? 'limited'
              : 'available';

      return {
        optionId: option.id,
        title: option.title,
        status: optionStatus,
        availableSlots: optionAvailableSlots,
        totalSlots: optionTotalSlots,
        bookedSlots: optionBookedSlots,
        heldSlots: optionHeldSlots,
        isBlocked: isBlocked || optionBlocked || !scheduled.scheduled,
        note: isBlocked
          ? (tourDay?.note ?? 'Tour is not available for this date.')
          : optionBlocked
            ? (optionDay?.note ?? option.availabilityNote ?? 'Option is blocked for this date.')
            : !scheduled.scheduled
              ? scheduled.note
              : (optionDay?.note ?? option.availabilityNote),
      } satisfies OptionAvailabilitySnapshot;
    });

    availability.push({
      date: dateKey,
      totalSlots,
      bookedSlots,
      heldSlots,
      availableSlots,
      isBlocked,
      note: tourDay?.note ?? null,
      status,
      options: optionSnapshots,
    });
  }

  return {
    tourId: data.tour.id,
    tourCapacity: data.tour.capacity,
    from: args.from,
    to: args.to,
    availability,
  };
}

export function extractOptionIdFromSelection(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return asString((value as { id?: unknown }).id);
}

export async function validateTourOptionSelectionAvailability(
  tx: PrismaScope,
  args: {
    tourId: string;
    date: string;
    requestedSlots: number;
    optionId?: string | null;
    excludeCartItemIds?: string[];
  }
) {
  const snapshot = await listTourAvailabilityByDate(tx, {
    tourId: args.tourId,
    from: args.date,
    to: args.date,
    excludeCartItemIds: args.excludeCartItemIds,
  });

  if (!snapshot) {
    return { ok: false as const, reason: 'TOUR_NOT_FOUND' as const };
  }

  const [day] = snapshot.availability;
  if (!day) {
    return { ok: false as const, reason: 'TOUR_NOT_FOUND' as const };
  }

  if (args.optionId) {
    const option = day.options.find((entry) => entry.optionId === args.optionId);

    if (!option) {
      return { ok: false as const, reason: 'OPTION_NOT_FOUND' as const };
    }

    if (option.isBlocked || option.status === 'blocked') {
      return { ok: false as const, reason: 'OPTION_BLOCKED' as const, option };
    }

    if (option.availableSlots < args.requestedSlots) {
      return { ok: false as const, reason: 'OPTION_INSUFFICIENT' as const, option };
    }

    return { ok: true as const, snapshot: day, option };
  }

  if (day.isBlocked || day.status === 'blocked') {
    return { ok: false as const, reason: 'TOUR_BLOCKED' as const, snapshot: day };
  }

  if (day.availableSlots < args.requestedSlots) {
    return { ok: false as const, reason: 'TOUR_INSUFFICIENT' as const, snapshot: day };
  }

  return { ok: true as const, snapshot: day };
}

export async function adjustOptionBookedSlotsForBooking(
  tx: PrismaScope,
  args: {
    tourId: string;
    optionId?: string | null;
    bookingDate: Date | null;
    slots: number;
    delta: 'increment' | 'decrement';
    fallbackTotalSlots: number;
  }
) {
  const { optionId, bookingDate, slots, delta, fallbackTotalSlots, tourId } = args;

  if (!optionId || !bookingDate || slots <= 0) {
    return;
  }

  const option = await tx.tourOption.findUnique({
    where: { id: optionId },
    select: {
      id: true,
      capacityRules: true,
    },
  });

  if (!option) {
    return;
  }

  const totalSlots = deriveOptionCapacity(
    {
      id: option.id,
      title: '',
      status: 'active',
      timeSlots: [],
      availabilityNote: null,
      scheduleRules: null,
      capacityRules: option.capacityRules,
    },
    fallbackTotalSlots
  );

  await tx.tourOptionAvailability.upsert({
    where: {
      optionId_date: {
        optionId,
        date: bookingDate,
      },
    },
    create: {
      tourId,
      optionId,
      date: bookingDate,
      totalSlots,
      bookedSlots: delta === 'increment' ? slots : 0,
    },
    update: {
      bookedSlots: delta === 'increment' ? { increment: slots } : { decrement: slots },
    },
  });

  if (delta === 'decrement') {
    await tx.tourOptionAvailability.updateMany({
      where: {
        optionId,
        date: bookingDate,
        bookedSlots: { lt: 0 },
      },
      data: { bookedSlots: 0 },
    });
  }
}
