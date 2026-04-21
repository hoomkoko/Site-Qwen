import { parseReusableDatePlansSetting } from './operational-master-data';

export const WEEKDAY_CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const;

export type WeekdayCode = (typeof WEEKDAY_CODES)[number];
export type DerivedAvailabilityState =
  | 'available'
  | 'limited'
  | 'blocked'
  | 'unscheduled'
  | 'inactive';

export interface AvailabilityRuleSource {
  id?: string | null;
  title?: string | null;
  status?: string | null;
  timeSlots?: string[] | null;
  availabilityNote?: string | null;
  scheduleRules?: unknown;
  capacityRules?: unknown;
  optionContent?: unknown;
}

export interface DerivedAvailabilityDay {
  date: string;
  dayCode: WeekdayCode;
  state: DerivedAvailabilityState;
  reasons: string[];
  matchingWindows: string[];
  timeSlots: string[];
  slotDetails: Array<{
    slot: string;
    capacity: number | null;
    note: string | null;
  }>;
  isScheduled: boolean;
  isBlackout: boolean;
}

export interface DerivedAvailabilitySummary {
  scheduleSummary: string;
  recurrenceSummary: string;
  blackoutSummary: string;
  capacitySummary: string;
  hasStructuredRules: boolean;
  hasRuleCoverage: boolean;
  hasAvailableDay: boolean;
  hasFutureCoverage: boolean;
  todayState: DerivedAvailabilityState;
  bookableToday: boolean;
  availableDays: number;
  limitedDays: number;
  blockedDays: number;
  unscheduledDays: number;
  inactiveDays: number;
  scheduledDays: number;
  blackoutCount: number;
  operatingWindowCount: number;
  timeSlotCount: number;
  capacityMode: string | null;
  bookingCutoffHours: number | null;
  releaseWindowHours: number | null;
  stockWarningThreshold: number | null;
  manualSoldOutOverride: boolean;
  availabilityType: string;
}

export interface DerivedAvailabilityCalendar {
  optionId: string | null;
  optionTitle: string | null;
  windowStart: string;
  windowEnd: string;
  days: DerivedAvailabilityDay[];
  summary: DerivedAvailabilitySummary;
}

export interface DeriveAvailabilityOptions {
  startDate?: string | Date;
  days?: number;
  now?: string | Date;
}

export const WEEKDAY_LABELS: Record<WeekdayCode, string> = {
  MO: 'Mon',
  TU: 'Tue',
  WE: 'Wed',
  TH: 'Thu',
  FR: 'Fri',
  SA: 'Sat',
  SU: 'Sun',
};

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_WINDOW_DAYS = 28;
const JS_DAY_TO_WEEKDAY: WeekdayCode[] = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

interface NormalizedRecurrence {
  frequency: string;
  interval: number;
  daysOfWeek: WeekdayCode[];
  startDate: string | null;
  endDate: string | null;
  bookingCutoffHours: number | null;
}

interface NormalizedOperatingWindow {
  label: string;
  startTime: string | null;
  endTime: string | null;
  daysOfWeek: WeekdayCode[];
  note: string | null;
}

interface NormalizedBlackout {
  startDate: string;
  endDate: string;
  reason: string | null;
}

interface NormalizedReusableDatePlan {
  id: string;
  label: string;
  applicability: 'date_range' | 'monthly' | 'yearly';
  startDate: string;
  endDate: string;
  monthStart: number | null;
  monthEnd: number | null;
  daysOfWeek: WeekdayCode[];
}

interface NormalizedCapacityRules {
  mode: string | null;
  maxGuests: number | null;
  releaseWindowHours: number | null;
  slotOverrides: Array<{ slot: string; capacity: number | null; note: string | null }>;
}

function asString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asBoolean(value: unknown) {
  return value === true;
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

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
    : [];
}

function asStringList(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => asString(item)).filter((item): item is string => Boolean(item))
    : [];
}

function dedupe<T>(values: T[]) {
  return [...new Set(values)];
}

function toUtcDate(value: string | Date | undefined | null, fallback = new Date()) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }

  if (typeof value === 'string') {
    if (ISO_DATE_PATTERN.test(value)) {
      return new Date(`${value}T00:00:00.000Z`);
    }

    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
    }
  }

  return new Date(
    Date.UTC(fallback.getUTCFullYear(), fallback.getUTCMonth(), fallback.getUTCDate())
  );
}

function toDateTime(value: string | Date | undefined | null, fallback = new Date()) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(value.getTime());
  }

  if (typeof value === 'string') {
    if (ISO_DATE_PATTERN.test(value)) {
      return new Date(`${value}T12:00:00.000Z`);
    }

    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return fallback;
}

function toIsoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, offset: number) {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + offset);
  return next;
}

function daysBetween(from: string, to: string) {
  const start = toUtcDate(from);
  const end = toUtcDate(to);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

function isDateWithinRange(date: string, startDate: string | null, endDate: string | null) {
  if (startDate && date < startDate) {
    return false;
  }

  if (endDate && date > endDate) {
    return false;
  }

  return true;
}

function weekdayCodeForDate(date: string): WeekdayCode {
  return JS_DAY_TO_WEEKDAY[toUtcDate(date).getUTCDay()];
}

function normalizeScheduleDate(value: unknown) {
  const normalized = asString(value);
  return normalized && ISO_DATE_PATTERN.test(normalized) ? normalized : null;
}

function normalizeSlotKey(value: string) {
  return value.trim().toLowerCase();
}

function pluralize(label: string, count: number) {
  return `${count} ${label}${count === 1 ? '' : 's'}`;
}

function humanizeLabel(value: string) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatWeekdayList(days: WeekdayCode[]) {
  return days.map((day) => WEEKDAY_LABELS[day]).join(', ');
}

function describeRecurrenceFrequency(frequency: string, interval: number) {
  switch (frequency) {
    case 'daily':
      return interval > 1 ? `Every ${interval} days` : 'Daily';
    case 'weekly':
      return interval > 1 ? `Every ${interval} weeks` : 'Weekly';
    case 'selected_days':
      return 'Selected days';
    case 'seasonal':
      return 'Seasonal';
    default:
      return 'Manual only';
  }
}

function humanizeCapacityMode(mode: string | null) {
  return mode ? humanizeLabel(mode) : null;
}

function normalizeRecurrence(value: unknown): NormalizedRecurrence | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }

  const frequency = asString(record.frequency) ?? 'manual';
  const interval = asNumber(record.interval) ?? 1;
  const daysOfWeek = normalizeWeekdayCodes(record.daysOfWeek);
  const startDate = normalizeScheduleDate(record.startDate);
  const endDate = normalizeScheduleDate(record.endDate);
  const bookingCutoffHours = asNumber(record.bookingCutoffHours);

  if (
    frequency === 'manual' &&
    !daysOfWeek.length &&
    !startDate &&
    !endDate &&
    bookingCutoffHours === null
  ) {
    return null;
  }

  return {
    frequency,
    interval: interval > 0 ? interval : 1,
    daysOfWeek,
    startDate,
    endDate,
    bookingCutoffHours,
  };
}

function normalizeOperatingWindows(value: unknown) {
  return asRecordArray(value)
    .map((window, index) => {
      const label = asString(window.label) ?? `Window ${index + 1}`;
      return {
        label,
        startTime: asString(window.startTime),
        endTime: asString(window.endTime),
        daysOfWeek: normalizeWeekdayCodes(window.daysOfWeek),
        note: asString(window.note),
      } satisfies NormalizedOperatingWindow;
    })
    .filter((window) => window.label.length > 0);
}

function normalizeBlackouts(value: unknown) {
  return asRecordArray(value)
    .map((blackout) => {
      const startDate = normalizeScheduleDate(blackout.startDate);
      if (!startDate) {
        return null;
      }

      return {
        startDate,
        endDate: normalizeScheduleDate(blackout.endDate) ?? startDate,
        reason: asString(blackout.reason),
      } satisfies NormalizedBlackout;
    })
    .filter((blackout): blackout is NormalizedBlackout => Boolean(blackout));
}

function normalizeReusableDatePlans(value: unknown) {
  return parseReusableDatePlansSetting(value)
    .map((plan) => {
      const startDate = normalizeScheduleDate(plan.startDate);
      if (!startDate) {
        return null;
      }

      return {
        id: plan.id,
        label: plan.label,
        applicability: plan.applicability ?? 'date_range',
        startDate,
        endDate: normalizeScheduleDate(plan.endDate) ?? startDate,
        monthStart: plan.monthStart ?? null,
        monthEnd: plan.monthEnd ?? null,
        daysOfWeek: normalizeWeekdayCodes(plan.daysOfWeek),
      } satisfies NormalizedReusableDatePlan;
    })
    .filter((plan): plan is NormalizedReusableDatePlan => Boolean(plan));
}

function normalizeCapacityRules(value: unknown): NormalizedCapacityRules | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }

  return {
    mode: asString(record.mode) ?? 'fixed_total',
    maxGuests: asNumber(record.maxGuests),
    releaseWindowHours: asNumber(record.releaseWindowHours),
    slotOverrides: asRecordArray(record.slotOverrides)
      .map((override) => {
        const slot = asString(override.slot);
        if (!slot) {
          return null;
        }

        return {
          slot,
          capacity: asNumber(override.capacity),
          note: asString(override.note),
        };
      })
      .filter(
        (override): override is { slot: string; capacity: number | null; note: string | null } =>
          Boolean(override)
      ),
  };
}

function isMonthInRange(month: number, start: number | null, end: number | null): boolean {
  if (start === null || end === null) return false;
  if (start <= end) {
    return month >= start && month <= end;
  }
  // Wraps across year boundary (e.g. Nov–Feb)
  return month >= start || month <= end;
}

function isDateCoveredByPlan(date: string, plan: NormalizedReusableDatePlan): boolean {
  const dayOfWeekMatch =
    !plan.daysOfWeek.length || plan.daysOfWeek.includes(weekdayCodeForDate(date));
  if (!dayOfWeekMatch) return false;

  const month = Number(date.split('-')[1]);

  if (plan.applicability === 'yearly') {
    return isMonthInRange(month, plan.monthStart, plan.monthEnd);
  }

  if (plan.applicability === 'monthly') {
    return (
      isDateWithinRange(date, plan.startDate, plan.endDate) &&
      isMonthInRange(month, plan.monthStart, plan.monthEnd)
    );
  }

  return isDateWithinRange(date, plan.startDate, plan.endDate);
}

function describeBlackoutSummary(blackouts: NormalizedBlackout[]) {
  if (!blackouts.length) {
    return 'No blackout rules';
  }

  return `${pluralize('blackout date', blackouts.length)} configured`;
}

function describeRecurrenceSummary(recurrence: NormalizedRecurrence | null) {
  if (!recurrence) {
    return 'No recurrence model';
  }

  const dateWindow = [recurrence.startDate, recurrence.endDate]
    .filter((value): value is string => Boolean(value))
    .join(' to ');
  const daysSummary = recurrence.daysOfWeek.length
    ? formatWeekdayList(recurrence.daysOfWeek)
    : null;
  const cutoffSummary =
    recurrence.bookingCutoffHours !== null ? `cutoff ${recurrence.bookingCutoffHours}h` : null;

  return [
    describeRecurrenceFrequency(recurrence.frequency, recurrence.interval),
    daysSummary,
    dateWindow || null,
    cutoffSummary,
  ]
    .filter((value): value is string => Boolean(value))
    .join(' · ');
}

function describeDatePlanSummary(datePlans: NormalizedReusableDatePlan[]) {
  if (!datePlans.length) {
    return null;
  }

  if (datePlans.length === 1) {
    const [plan] = datePlans;
    if (!plan) {
      return null;
    }

    return `Date plan · ${plan.label}`;
  }

  return `${pluralize('date plan', datePlans.length)} linked`;
}

function describeCapacitySummary(
  capacityRules: NormalizedCapacityRules | null,
  manualSoldOutOverride: boolean
) {
  if (!capacityRules) {
    return manualSoldOutOverride ? 'Manual sold-out override' : 'Capacity model needed';
  }

  const mode = humanizeCapacityMode(capacityRules.mode) ?? 'Capacity rules';
  const parts = [mode];

  if (capacityRules.maxGuests !== null) {
    parts.push(`max ${capacityRules.maxGuests} guests`);
  }

  if (capacityRules.slotOverrides.length) {
    parts.push(pluralize('slot override', capacityRules.slotOverrides.length));
  }

  if (capacityRules.releaseWindowHours !== null) {
    parts.push(`release ${capacityRules.releaseWindowHours}h`);
  }

  return parts.join(' · ');
}

function describeScheduleSummary(params: {
  recurrenceSummary: string;
  blackoutCount: number;
  operatingWindowCount: number;
  timeSlotCount: number;
  availabilityNote: string | null;
  manualSoldOutOverride: boolean;
}) {
  const {
    recurrenceSummary,
    blackoutCount,
    operatingWindowCount,
    timeSlotCount,
    availabilityNote,
    manualSoldOutOverride,
  } = params;

  if (manualSoldOutOverride) {
    return 'Manual sold-out override';
  }

  if (operatingWindowCount > 0) {
    return recurrenceSummary !== 'No recurrence model'
      ? `${pluralize('schedule window', operatingWindowCount)} · ${recurrenceSummary}`
      : `${pluralize('schedule window', operatingWindowCount)} configured`;
  }

  if (timeSlotCount > 0) {
    return recurrenceSummary !== 'No recurrence model'
      ? `${pluralize('time slot', timeSlotCount)} · ${recurrenceSummary}`
      : `${pluralize('time slot', timeSlotCount)} configured`;
  }

  if (recurrenceSummary !== 'No recurrence model') {
    return recurrenceSummary;
  }

  if (blackoutCount > 0) {
    return `${pluralize('blackout date', blackoutCount)} only`;
  }

  if (availabilityNote) {
    return 'Availability note only';
  }

  return 'Schedule needed';
}

function matchesRecurrence(
  date: string,
  recurrence: NormalizedRecurrence | null,
  anchorDate: string
): boolean | null {
  if (!recurrence) {
    return null;
  }

  if (!isDateWithinRange(date, recurrence.startDate, recurrence.endDate)) {
    return false;
  }

  const weekday = weekdayCodeForDate(date);
  const anchor = recurrence.startDate ?? anchorDate;
  const diffDays = daysBetween(anchor, date);

  if (diffDays < 0) {
    return false;
  }

  switch (recurrence.frequency) {
    case 'daily':
      return diffDays % recurrence.interval === 0;
    case 'weekly': {
      const weekIndex = Math.floor(diffDays / 7);
      const recurringDays = recurrence.daysOfWeek.length
        ? recurrence.daysOfWeek
        : [weekdayCodeForDate(anchor)];
      return weekIndex % recurrence.interval === 0 && recurringDays.includes(weekday);
    }
    case 'selected_days':
    case 'seasonal':
      return recurrence.daysOfWeek.length ? recurrence.daysOfWeek.includes(weekday) : true;
    default:
      return recurrence.daysOfWeek.length ? recurrence.daysOfWeek.includes(weekday) : false;
  }
}

function windowMatchesDate(window: NormalizedOperatingWindow, date: string) {
  return !window.daysOfWeek.length || window.daysOfWeek.includes(weekdayCodeForDate(date));
}

function findBlackoutForDate(date: string, blackouts: NormalizedBlackout[]) {
  return blackouts.find((blackout) =>
    isDateWithinRange(date, blackout.startDate, blackout.endDate)
  );
}

function buildSlotDetails(
  timeSlots: string[],
  capacityRules: NormalizedCapacityRules | null
): Array<{ slot: string; capacity: number | null; note: string | null }> {
  const overrideMap = new Map(
    (capacityRules?.slotOverrides ?? []).map((override) => [
      normalizeSlotKey(override.slot),
      override,
    ])
  );

  if (timeSlots.length) {
    return timeSlots.map((slot) => {
      const override = overrideMap.get(normalizeSlotKey(slot));
      return {
        slot,
        capacity: override?.capacity ?? null,
        note: override?.note ?? null,
      };
    });
  }

  return (capacityRules?.slotOverrides ?? []).map((override) => ({
    slot: override.slot,
    capacity: override.capacity,
    note: override.note,
  }));
}

function hoursUntilDate(date: string, now: string | Date | undefined) {
  const target = new Date(`${date}T12:00:00.000Z`);
  const current = toDateTime(now);
  return (target.getTime() - current.getTime()) / 3_600_000;
}

function isAwaitingReleaseWindow(
  date: string,
  releaseWindowHours: number | null,
  now?: string | Date
) {
  if (releaseWindowHours === null || releaseWindowHours <= 0) {
    return false;
  }

  return hoursUntilDate(date, now) > releaseWindowHours;
}

function isInsideBookingCutoff(date: string, cutoffHours: number | null, now?: string | Date) {
  if (cutoffHours === null || cutoffHours <= 0) {
    return false;
  }

  const hoursUntil = hoursUntilDate(date, now);
  return hoursUntil >= 0 && hoursUntil <= cutoffHours;
}

function resolveCapacityPosture(params: {
  capacityRules: NormalizedCapacityRules | null;
  slotDetails: Array<{ slot: string; capacity: number | null; note: string | null }>;
  stockWarningThreshold: number | null;
}) {
  const { capacityRules, slotDetails, stockWarningThreshold } = params;
  const maxGuests = capacityRules?.maxGuests ?? null;
  const capacities = slotDetails
    .map((detail) => detail.capacity)
    .filter((capacity): capacity is number => capacity !== null);
  const zeroCapacitySlots = capacities.filter((capacity) => capacity <= 0).length;
  const positiveCapacitySlots = capacities.filter((capacity) => capacity > 0).length;
  const allSlotsClosed = slotDetails.length > 0 && zeroCapacitySlots === slotDetails.length;
  const lowSlotCapacity =
    stockWarningThreshold !== null &&
    capacities.some((capacity) => capacity > 0 && capacity <= stockWarningThreshold);
  const lowFixedCapacity =
    stockWarningThreshold !== null &&
    maxGuests !== null &&
    maxGuests > 0 &&
    maxGuests <= stockWarningThreshold;

  return {
    allSlotsClosed: (maxGuests !== null && maxGuests <= 0) || allSlotsClosed,
    partiallyLimited: positiveCapacitySlots > 0 && zeroCapacitySlots > 0,
    lowCapacity: lowSlotCapacity || lowFixedCapacity,
  };
}

export function normalizeWeekdayCode(value: unknown): WeekdayCode | null {
  const raw = asString(value);
  if (!raw) {
    return null;
  }

  const normalized = raw.replace(/\./g, '').trim().toUpperCase();

  if ((WEEKDAY_CODES as readonly string[]).includes(normalized)) {
    return normalized as WeekdayCode;
  }

  if (normalized.startsWith('MON')) return 'MO';
  if (normalized === 'TUE' || normalized === 'TUES' || normalized.startsWith('TUESDAY'))
    return 'TU';
  if (normalized.startsWith('WED')) return 'WE';
  if (
    normalized === 'THU' ||
    normalized === 'THUR' ||
    normalized === 'THURS' ||
    normalized.startsWith('THURSDAY')
  )
    return 'TH';
  if (normalized.startsWith('FRI')) return 'FR';
  if (normalized.startsWith('SAT')) return 'SA';
  if (normalized.startsWith('SUN')) return 'SU';

  return null;
}

export function normalizeWeekdayCodes(value: unknown) {
  const values = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(/[\s,]+/)
      : [];

  return dedupe(
    values
      .map((item) => normalizeWeekdayCode(item))
      .filter((item): item is WeekdayCode => Boolean(item))
  );
}

export function deriveAvailabilityCalendar(
  source: AvailabilityRuleSource,
  options: DeriveAvailabilityOptions = {}
): DerivedAvailabilityCalendar {
  const windowDays = Math.max(1, options.days ?? DEFAULT_WINDOW_DAYS);
  const windowStartDate = toUtcDate(options.startDate);
  const windowStart = toIsoDate(windowStartDate);
  const windowEnd = toIsoDate(addDays(windowStartDate, windowDays - 1));
  const status = (source.status ?? 'active').toLowerCase();
  const isInactive = status === 'inactive';
  const scheduleRules = asRecord(source.scheduleRules);
  const capacityRules = normalizeCapacityRules(source.capacityRules);
  const optionContent = asRecord(source.optionContent);
  const optionRelease = asRecord(optionContent?.release);
  const optionOperations = asRecord(optionContent?.operations);
  const reusableDatePlans = normalizeReusableDatePlans(optionOperations?.datePlans);
  const timeSlots = asStringList(source.timeSlots);
  const availabilityNote = asString(source.availabilityNote);
  const recurrence = normalizeRecurrence(scheduleRules?.recurrence);
  const operatingWindows = normalizeOperatingWindows(scheduleRules?.operatingWindows);
  const blackouts = normalizeBlackouts(scheduleRules?.blackoutDates);
  const bookingCutoffHours =
    recurrence?.bookingCutoffHours ?? asNumber(optionOperations?.bookingCutoffHours);
  const releaseWindowHours =
    capacityRules?.releaseWindowHours ?? asNumber(optionOperations?.releaseWindowHours);
  const manualSoldOutOverride = asBoolean(optionRelease?.manualSoldOutOverride);
  const stockWarningThreshold = asNumber(optionRelease?.stockWarningThreshold);
  const availabilityType =
    asString(optionOperations?.availabilityType) ??
    (timeSlots.length > 0 ? 'START_TIME' : 'OPENING_HOURS');
  const hasStructuredRules =
    reusableDatePlans.length > 0 ||
    Boolean(recurrence) ||
    operatingWindows.length > 0 ||
    timeSlots.length > 0;
  const slotDetails = buildSlotDetails(timeSlots, capacityRules);
  const capacityPosture = resolveCapacityPosture({
    capacityRules,
    slotDetails,
    stockWarningThreshold,
  });

  const days = Array.from({ length: windowDays }, (_, index) => {
    const date = toIsoDate(addDays(windowStartDate, index));
    const matchingWindows = operatingWindows
      .filter((window) => windowMatchesDate(window, date))
      .map((window) => window.label);
    const matchingDatePlans = reusableDatePlans.filter((plan) => isDateCoveredByPlan(date, plan));
    const recurrenceMatch = reusableDatePlans.length
      ? matchingDatePlans.length > 0
      : matchesRecurrence(date, recurrence, windowStart);
    const windowMatch = operatingWindows.length ? matchingWindows.length > 0 : null;
    const isScheduled =
      recurrenceMatch !== null && windowMatch !== null
        ? recurrenceMatch && windowMatch
        : recurrenceMatch !== null
          ? recurrenceMatch
          : windowMatch !== null
            ? windowMatch
            : timeSlots.length > 0;
    const blackout = findBlackoutForDate(date, blackouts);
    const reasons: string[] = [];

    if (matchingDatePlans.length) {
      reasons.push(`Date plans: ${matchingDatePlans.map((plan) => plan.label).join(', ')}.`);
    } else if (recurrence && recurrenceMatch) {
      reasons.push(`Recurrence covers ${WEEKDAY_LABELS[weekdayCodeForDate(date)]}.`);
    }

    if (matchingWindows.length) {
      reasons.push(`Operating windows: ${matchingWindows.join(', ')}.`);
    }

    if (timeSlots.length) {
      reasons.push(`Time slots: ${timeSlots.join(', ')}.`);
    }

    if (availabilityNote) {
      reasons.push(`Availability note: ${availabilityNote}.`);
    }

    if (isInactive) {
      return {
        date,
        dayCode: weekdayCodeForDate(date),
        state: 'inactive',
        reasons: ['Option is inactive.'],
        matchingWindows,
        timeSlots,
        slotDetails,
        isScheduled,
        isBlackout: false,
      } satisfies DerivedAvailabilityDay;
    }

    if (blackout) {
      return {
        date,
        dayCode: weekdayCodeForDate(date),
        state: 'blocked',
        reasons: [
          blackout.reason ? `Blackout: ${blackout.reason}.` : 'Blackout rule blocks this date.',
          ...reasons,
        ],
        matchingWindows,
        timeSlots,
        slotDetails,
        isScheduled,
        isBlackout: true,
      } satisfies DerivedAvailabilityDay;
    }

    if (manualSoldOutOverride) {
      return {
        date,
        dayCode: weekdayCodeForDate(date),
        state: 'blocked',
        reasons: ['Manual sold-out override is enabled.', ...reasons],
        matchingWindows,
        timeSlots,
        slotDetails,
        isScheduled,
        isBlackout: false,
      } satisfies DerivedAvailabilityDay;
    }

    if (!isScheduled) {
      return {
        date,
        dayCode: weekdayCodeForDate(date),
        state: 'unscheduled',
        reasons: [
          availabilityNote
            ? 'No machine-readable rule covers this date yet.'
            : reusableDatePlans.length > 0
              ? 'No linked date plan covers this date.'
              : 'No recurrence, window, or slot rule covers this date.',
        ],
        matchingWindows,
        timeSlots,
        slotDetails,
        isScheduled: false,
        isBlackout: false,
      } satisfies DerivedAvailabilityDay;
    }

    if (capacityPosture.allSlotsClosed) {
      return {
        date,
        dayCode: weekdayCodeForDate(date),
        state: 'blocked',
        reasons: ['Capacity rules close every departure for this option.', ...reasons],
        matchingWindows,
        timeSlots,
        slotDetails,
        isScheduled,
        isBlackout: false,
      } satisfies DerivedAvailabilityDay;
    }

    const limitingReasons: string[] = [];

    if (isAwaitingReleaseWindow(date, releaseWindowHours, options.now)) {
      limitingReasons.push(`Release window opens ${releaseWindowHours}h before departure.`);
    }

    if (isInsideBookingCutoff(date, bookingCutoffHours, options.now)) {
      limitingReasons.push(`Booking cutoff closes ${bookingCutoffHours}h before departure.`);
    }

    if (capacityPosture.partiallyLimited) {
      limitingReasons.push('Slot overrides limit part of the departure set.');
    }

    if (capacityPosture.lowCapacity) {
      limitingReasons.push('Capacity posture is in the stock-warning range.');
    }

    return {
      date,
      dayCode: weekdayCodeForDate(date),
      state: limitingReasons.length ? 'limited' : 'available',
      reasons: [...limitingReasons, ...reasons],
      matchingWindows,
      timeSlots,
      slotDetails,
      isScheduled,
      isBlackout: false,
    } satisfies DerivedAvailabilityDay;
  });

  const recurrenceSummary =
    describeDatePlanSummary(reusableDatePlans) ?? describeRecurrenceSummary(recurrence);
  const blackoutSummary = describeBlackoutSummary(blackouts);
  const capacitySummary = describeCapacitySummary(capacityRules, manualSoldOutOverride);
  const scheduleSummary = describeScheduleSummary({
    recurrenceSummary,
    blackoutCount: blackouts.length,
    operatingWindowCount: operatingWindows.length,
    timeSlotCount: timeSlots.length,
    availabilityNote,
    manualSoldOutOverride,
  });
  const availableDays = days.filter((day) => day.state === 'available').length;
  const limitedDays = days.filter((day) => day.state === 'limited').length;
  const blockedDays = days.filter((day) => day.state === 'blocked').length;
  const unscheduledDays = days.filter((day) => day.state === 'unscheduled').length;
  const inactiveDays = days.filter((day) => day.state === 'inactive').length;
  const scheduledDays = days.filter((day) => day.isScheduled).length;
  const hasRuleCoverage = hasStructuredRules && scheduledDays > 0;
  const todayState = days[0]?.state ?? (isInactive ? 'inactive' : 'unscheduled');

  return {
    optionId: source.id ?? null,
    optionTitle: source.title ?? null,
    windowStart,
    windowEnd,
    days,
    summary: {
      scheduleSummary,
      recurrenceSummary,
      blackoutSummary,
      capacitySummary,
      hasStructuredRules,
      hasRuleCoverage,
      hasAvailableDay: availableDays > 0,
      hasFutureCoverage: hasRuleCoverage,
      todayState,
      bookableToday: todayState === 'available',
      availableDays,
      limitedDays,
      blockedDays,
      unscheduledDays,
      inactiveDays,
      scheduledDays,
      blackoutCount: blackouts.length,
      operatingWindowCount: operatingWindows.length,
      timeSlotCount: timeSlots.length,
      capacityMode: humanizeCapacityMode(capacityRules?.mode ?? null),
      bookingCutoffHours,
      releaseWindowHours,
      stockWarningThreshold,
      manualSoldOutOverride,
      availabilityType,
    },
  };
}

export function summarizeAvailabilityRules(
  source: AvailabilityRuleSource,
  options?: DeriveAvailabilityOptions
) {
  return deriveAvailabilityCalendar(source, options).summary;
}
