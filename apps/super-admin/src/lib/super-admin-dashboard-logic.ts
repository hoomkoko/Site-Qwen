import type { BookingRecord } from './super-admin-bookings-data';

export type DashboardDateRangeKey = 'today' | '7d' | '30d' | 'month' | 'custom';

export interface DashboardDateWindow {
  key: DashboardDateRangeKey;
  label: string;
  from: Date;
  to: Date;
  fromInput: string;
  toInput: string;
  compareEnabled: boolean;
  compareFrom: Date | null;
  compareTo: Date | null;
  compareLabel: string | null;
  totalDays: number;
}

export interface DashboardTaskOrderInput {
  id: string;
  priority: number;
  createdAt?: string | null;
}

const DAY_MS = 86_400_000;

function startOfDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 0, 0, 0, 0);
}

function endOfDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 23, 59, 59, 999);
}

function addDays(value: Date, days: number) {
  const next = new Date(value);
  next.setDate(next.getDate() + days);
  return next;
}

function dateToInput(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseInputDate(value: string | undefined) {
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00`);
  if (!Number.isFinite(parsed.getTime())) return null;
  return parsed;
}

function normalizedRangeKey(value?: string): DashboardDateRangeKey {
  if (
    value === 'today' ||
    value === '7d' ||
    value === '30d' ||
    value === 'month' ||
    value === 'custom'
  ) {
    return value;
  }
  return '7d';
}

function rangeLabel(key: DashboardDateRangeKey) {
  if (key === 'today') return 'Today';
  if (key === '7d') return 'Last 7 days';
  if (key === '30d') return 'Last 30 days';
  if (key === 'month') return 'This month';
  return 'Custom';
}

function computeTotalDays(from: Date, to: Date) {
  const fromDay = startOfDay(from).getTime();
  const toDay = startOfDay(to).getTime();
  return Math.max(1, Math.floor((toDay - fromDay) / DAY_MS) + 1);
}

export function resolveDashboardDateWindow(
  params: { range?: string; compare?: string; from?: string; to?: string },
  now: Date = new Date()
): DashboardDateWindow {
  const key = normalizedRangeKey(params.range);
  const compareEnabled = params.compare === 'prev';
  const nowDay = startOfDay(now);

  let from = nowDay;
  let to = endOfDay(now);

  if (key === 'today') {
    from = nowDay;
    to = endOfDay(now);
  } else if (key === '7d') {
    from = startOfDay(addDays(nowDay, -6));
    to = endOfDay(now);
  } else if (key === '30d') {
    from = startOfDay(addDays(nowDay, -29));
    to = endOfDay(now);
  } else if (key === 'month') {
    from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    to = endOfDay(now);
  } else {
    const parsedFrom = parseInputDate(params.from);
    const parsedTo = parseInputDate(params.to);

    if (parsedFrom && parsedTo) {
      const lower = parsedFrom <= parsedTo ? parsedFrom : parsedTo;
      const upper = parsedFrom <= parsedTo ? parsedTo : parsedFrom;
      from = startOfDay(lower);
      to = endOfDay(upper);
    } else if (parsedFrom) {
      from = startOfDay(parsedFrom);
      to = endOfDay(parsedFrom);
    } else if (parsedTo) {
      from = startOfDay(parsedTo);
      to = endOfDay(parsedTo);
    } else {
      from = startOfDay(addDays(nowDay, -6));
      to = endOfDay(now);
    }
  }

  const totalDays = computeTotalDays(from, to);

  if (!compareEnabled) {
    return {
      key,
      label: rangeLabel(key),
      from,
      to,
      fromInput: dateToInput(from),
      toInput: dateToInput(to),
      compareEnabled,
      compareFrom: null,
      compareTo: null,
      compareLabel: null,
      totalDays,
    };
  }

  const compareTo = new Date(from.getTime() - 1);
  const compareFrom = new Date(compareTo.getTime() - (totalDays - 1) * DAY_MS);

  return {
    key,
    label: rangeLabel(key),
    from,
    to,
    fromInput: dateToInput(from),
    toInput: dateToInput(to),
    compareEnabled,
    compareFrom: startOfDay(compareFrom),
    compareTo: endOfDay(compareTo),
    compareLabel: `Previous ${totalDays} days`,
    totalDays,
  };
}

export function filterBookingsByDateWindow(
  bookings: readonly BookingRecord[],
  from: Date,
  to: Date
): BookingRecord[] {
  const fromTs = from.getTime();
  const toTs = to.getTime();

  return bookings.filter((booking) => {
    const createdAt = new Date(booking.createdAt).getTime();
    return Number.isFinite(createdAt) && createdAt >= fromTs && createdAt <= toTs;
  });
}

export function buildDayLabels(from: Date, totalDays: number) {
  const labels: string[] = [];
  const useWeekday = totalDays <= 7;

  for (let index = 0; index < totalDays; index += 1) {
    const day = addDays(startOfDay(from), index);
    labels.push(
      day.toLocaleDateString(
        'en-GB',
        useWeekday ? { weekday: 'short' } : { month: 'short', day: 'numeric' }
      )
    );
  }

  return labels;
}

export function buildDailySeries(
  bookings: readonly BookingRecord[],
  from: Date,
  totalDays: number,
  getValue: (booking: BookingRecord) => number
) {
  const values = Array(totalDays).fill(0) as number[];
  const fromTs = startOfDay(from).getTime();

  for (const booking of bookings) {
    const createdAt = new Date(booking.createdAt).getTime();
    if (!Number.isFinite(createdAt)) continue;
    const dayIndex = Math.floor((startOfDay(new Date(createdAt)).getTime() - fromTs) / DAY_MS);
    if (dayIndex < 0 || dayIndex >= totalDays) continue;
    values[dayIndex] += getValue(booking);
  }

  return values;
}

export function buildDailyRateSeries(
  bookings: readonly BookingRecord[],
  from: Date,
  totalDays: number,
  isNumerator: (booking: BookingRecord) => boolean
) {
  const numerator = Array(totalDays).fill(0) as number[];
  const denominator = Array(totalDays).fill(0) as number[];
  const fromTs = startOfDay(from).getTime();

  for (const booking of bookings) {
    const createdAt = new Date(booking.createdAt).getTime();
    if (!Number.isFinite(createdAt)) continue;
    const dayIndex = Math.floor((startOfDay(new Date(createdAt)).getTime() - fromTs) / DAY_MS);
    if (dayIndex < 0 || dayIndex >= totalDays) continue;
    denominator[dayIndex] += 1;
    if (isNumerator(booking)) numerator[dayIndex] += 1;
  }

  return denominator.map((count, index) => {
    if (!count) return 0;
    return Math.round((numerator[index] / count) * 1000) / 10;
  });
}

export function calculatePercentDelta(current: number, previous: number) {
  if (previous === 0) {
    if (current === 0) return 0;
    return 100;
  }

  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

export function sortTasksByPriorityAndAge<T extends DashboardTaskOrderInput>(tasks: readonly T[]) {
  return [...tasks].sort((left, right) => {
    if (left.priority !== right.priority) return left.priority - right.priority;

    const leftAge = left.createdAt ? new Date(left.createdAt).getTime() : Number.POSITIVE_INFINITY;
    const rightAge = right.createdAt
      ? new Date(right.createdAt).getTime()
      : Number.POSITIVE_INFINITY;

    if (leftAge !== rightAge) return leftAge - rightAge;
    return left.id.localeCompare(right.id);
  });
}
