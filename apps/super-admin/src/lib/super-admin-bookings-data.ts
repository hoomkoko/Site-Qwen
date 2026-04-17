import { fetchAdminGateway } from './admin-gateway';

// ─── Types ────────────────────────────────────────────────────────────────────

export type BookingStatus = 'confirmed' | 'pending' | 'cancelled' | 'completed' | 'refunded';

export type PaymentStatus = 'paid' | 'pending' | 'refunded' | 'failed' | 'partial';

export type CancellationStatus = 'active' | 'cancelled' | 'refunded';

export type BookingIssueSeverity = 'issue' | 'warning' | 'info';

export type BookingIssueFilter = BookingIssueSeverity | 'actionable';

export interface BookingIssue {
  code:
    | 'payment-failed'
    | 'pending-confirmation'
    | 'fulfillment-unclear'
    | 'refund-follow-up'
    | 'support-follow-up';
  title: string;
  detail: string;
  severity: BookingIssueSeverity;
}

export interface BookingParticipant {
  type: 'adult' | 'child' | 'infant';
  count: number;
  unitPrice: number;
}

export interface BookingRecord {
  id: string;
  reference: string;
  tourTitle: string;
  tourId: string;
  optionLabel: string;
  customerName: string;
  customerEmail: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  currency: string;
  formattedTotal: string;
  participants: BookingParticipant[];
  headcount: number;
  tourDate: string;
  tourDateLabel: string;
  createdAt: string;
  createdAtLabel: string;
  updatedAt: string;
  channel: string;
  notes: string;
  flagged: boolean;
  cancellationStatus: CancellationStatus;
  issues: BookingIssue[];
  topIssue: BookingIssue | null;
}

export interface BookingDetail extends BookingRecord {
  customerPhone?: string;
  customerCountry?: string;
  meetingPoint?: string;
  specialRequests?: string;
  internalNotes?: string;
  refundAmount?: number;
  timeline: BookingTimelineEvent[];
}

export interface BookingTimelineEvent {
  id: string;
  event: string;
  actor: string;
  timestamp: string;
  note?: string;
}

export interface BookingListResponse {
  bookings: BookingRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

type BookingRecordBase = Omit<BookingRecord, 'cancellationStatus' | 'issues' | 'topIssue'>;

function deriveCancellationStatus(status: BookingStatus): CancellationStatus {
  if (status === 'refunded') return 'refunded';
  if (status === 'cancelled') return 'cancelled';
  return 'active';
}

function issuePriority(severity: BookingIssueSeverity) {
  switch (severity) {
    case 'issue':
      return 0;
    case 'warning':
      return 1;
    default:
      return 2;
  }
}

type BookingIssueInput = Pick<BookingRecord, 'status' | 'paymentStatus' | 'flagged'>;

export function deriveBookingIssues(booking: BookingIssueInput): BookingIssue[] {
  const issues: BookingIssue[] = [];

  if (booking.paymentStatus === 'failed') {
    issues.push({
      code: 'payment-failed',
      title: 'Payment failed',
      detail: 'Payment capture failed and the booking needs payment recovery or manual follow-up.',
      severity: 'issue',
    });
  }

  if (booking.status === 'pending') {
    issues.push({
      code: 'pending-confirmation',
      title: 'Pending confirmation',
      detail: 'Booking is still pending and needs operator confirmation or escalation.',
      severity:
        booking.paymentStatus === 'paid' || booking.paymentStatus === 'partial'
          ? 'issue'
          : 'warning',
    });
  }

  if (
    (booking.paymentStatus === 'paid' || booking.paymentStatus === 'partial') &&
    booking.status !== 'confirmed' &&
    booking.status !== 'completed' &&
    booking.status !== 'cancelled' &&
    booking.status !== 'refunded'
  ) {
    issues.push({
      code: 'fulfillment-unclear',
      title: 'Fulfillment unclear',
      detail: 'Payment is registered but booking fulfillment has not moved into a confirmed state.',
      severity: 'warning',
    });
  }

  if (
    booking.status === 'cancelled' &&
    (booking.paymentStatus === 'paid' || booking.paymentStatus === 'partial')
  ) {
    issues.push({
      code: 'refund-follow-up',
      title: 'Refund follow-up',
      detail: 'Booking is cancelled while payment is still marked paid or partial.',
      severity: 'warning',
    });
  }

  if (booking.flagged) {
    issues.push({
      code: 'support-follow-up',
      title: 'Support follow-up',
      detail: 'Booking was flagged for manual review by operations or support.',
      severity: 'info',
    });
  }

  return issues.sort((left, right) => issuePriority(left.severity) - issuePriority(right.severity));
}

function hydrateBookingRecord(record: BookingRecordBase): BookingRecord {
  const issues = deriveBookingIssues(record);
  return {
    ...record,
    cancellationStatus: deriveCancellationStatus(record.status),
    issues,
    topIssue: issues[0] ?? null,
  };
}

export function matchesBookingIssueFilter(
  booking: Pick<BookingRecord, 'issues'>,
  filter?: BookingIssueFilter | ''
) {
  if (!filter) return true;
  if (filter === 'actionable') return booking.issues.length > 0;
  return booking.issues.some((issue) => issue.severity === filter);
}

export function getBookingIssueSummary(bookings: readonly BookingRecord[]) {
  return bookings.reduce(
    (summary, booking) => {
      if (booking.issues.length > 0) summary.actionableCount += 1;
      if (booking.issues.some((issue) => issue.severity === 'issue')) summary.issueCount += 1;
      if (booking.issues.some((issue) => issue.severity === 'warning')) summary.warningCount += 1;
      if (booking.issues.some((issue) => issue.code === 'payment-failed'))
        summary.paymentIssueCount += 1;
      if (booking.issues.some((issue) => issue.code === 'refund-follow-up'))
        summary.cancellationFollowUpCount += 1;
      if (booking.issues.some((issue) => issue.code === 'pending-confirmation'))
        summary.pendingConfirmationCount += 1;
      return summary;
    },
    {
      actionableCount: 0,
      issueCount: 0,
      warningCount: 0,
      paymentIssueCount: 0,
      cancellationFollowUpCount: 0,
      pendingConfirmationCount: 0,
    }
  );
}

// ─── Formatters ───────────────────────────────────────────────────────────────

function formatCurrency(amount: number, currency = 'TRY') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDateLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatDateTimeLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown time';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

// ─── Gateway mapper ───────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapGatewayBooking(raw: any): BookingRecord {
  const participants: BookingParticipant[] = [];
  if (raw.adults > 0)
    participants.push({ type: 'adult', count: raw.adults, unitPrice: raw.adultPrice ?? 0 });
  if (raw.children > 0)
    participants.push({ type: 'child', count: raw.children, unitPrice: raw.childPrice ?? 0 });
  if (raw.infants > 0) participants.push({ type: 'infant', count: raw.infants, unitPrice: 0 });

  const total = raw.totalPrice ?? raw.total ?? 0;
  const currency = raw.currency ?? 'TRY';

  const status = normalizeStatus(raw.status);
  const paymentStatus = normalizePaymentStatus(raw.paymentStatus);

  const baseRecord: BookingRecordBase = {
    id: raw.id ?? raw._id ?? '',
    reference:
      raw.reference ?? raw.confirmationCode ?? `BK-${(raw.id ?? '').slice(0, 8).toUpperCase()}`,
    tourTitle: raw.tour?.title ?? raw.tourTitle ?? 'Unknown Tour',
    tourId: raw.tourId ?? raw.tour?.id ?? '',
    optionLabel: raw.option?.name ?? raw.tourOption?.name ?? raw.optionLabel ?? 'Standard',
    customerName:
      (raw.customer?.name ??
        raw.guestName ??
        `${raw.firstName ?? ''} ${raw.lastName ?? ''}`.trim()) ||
      'Unknown Customer',
    customerEmail: raw.customer?.email ?? raw.guestEmail ?? raw.email ?? '',
    status,
    paymentStatus,
    totalAmount: total,
    currency,
    formattedTotal: formatCurrency(total, currency),
    participants,
    headcount:
      ((raw.adults ?? 0) + (raw.children ?? 0) + (raw.infants ?? 0) || raw.participants) ?? 1,
    tourDate: raw.tourDate ?? raw.startDate ?? '',
    tourDateLabel: formatDateLabel(raw.tourDate ?? raw.startDate ?? ''),
    createdAt: raw.createdAt ?? '',
    createdAtLabel: formatDateTimeLabel(raw.createdAt ?? ''),
    updatedAt: raw.updatedAt ?? '',
    channel: raw.channel ?? raw.source ?? 'direct',
    notes: raw.notes ?? raw.specialRequests ?? '',
    flagged: raw.flagged ?? raw.isFlagged ?? false,
  };

  return hydrateBookingRecord(baseRecord);
}

function normalizeStatus(raw: string | undefined): BookingStatus {
  const s = (raw ?? '').toLowerCase();
  if (s === 'confirmed' || s === 'approved') return 'confirmed';
  if (s === 'pending' || s === 'awaiting_payment') return 'pending';
  if (s === 'cancelled' || s === 'canceled') return 'cancelled';
  if (s === 'completed' || s === 'used') return 'completed';
  if (s === 'refunded') return 'refunded';
  return 'pending';
}

function normalizePaymentStatus(raw: string | undefined): PaymentStatus {
  const s = (raw ?? '').toLowerCase();
  if (s === 'paid' || s === 'captured') return 'paid';
  if (s === 'pending' || s === 'authorized') return 'pending';
  if (s === 'refunded') return 'refunded';
  if (s === 'failed' || s === 'declined') return 'failed';
  if (s === 'partial') return 'partial';
  return 'pending';
}

// ─── Mock data (for endpoints not yet live) ───────────────────────────────────

const MOCK_BOOKINGS: BookingRecord[] = (
  [
    {
      id: 'bk-001',
      reference: 'SL-240401-001',
      tourTitle: 'Bosphorus Dawn Yacht Experience',
      tourId: 'tour-bosphorus-dawn',
      optionLabel: 'Private Charter (8 pax)',
      customerName: 'Emre Yılmaz',
      customerEmail: 'emre.yilmaz@example.com',
      status: 'confirmed',
      paymentStatus: 'paid',
      totalAmount: 12800,
      currency: 'TRY',
      formattedTotal: 'TRY 12,800',
      participants: [{ type: 'adult', count: 4, unitPrice: 3200 }],
      headcount: 4,
      tourDate: '2026-04-18',
      tourDateLabel: '18 Apr 2026',
      createdAt: '2026-04-10T09:14:00Z',
      createdAtLabel: '10 Apr, 09:14',
      updatedAt: '2026-04-10T09:14:00Z',
      channel: 'direct',
      notes: '',
      flagged: false,
    },
    {
      id: 'bk-002',
      reference: 'SL-240401-002',
      tourTitle: 'Ottoman Terrace Dinner with Bosphorus View',
      tourId: 'tour-ottoman-dinner',
      optionLabel: 'Standard Table (2 pax)',
      customerName: 'Sophie Laurent',
      customerEmail: 'sophie.laurent@gmail.com',
      status: 'confirmed',
      paymentStatus: 'paid',
      totalAmount: 4600,
      currency: 'TRY',
      formattedTotal: 'TRY 4,600',
      participants: [{ type: 'adult', count: 2, unitPrice: 2300 }],
      headcount: 2,
      tourDate: '2026-04-15',
      tourDateLabel: '15 Apr 2026',
      createdAt: '2026-04-09T14:32:00Z',
      createdAtLabel: '09 Apr, 14:32',
      updatedAt: '2026-04-09T14:32:00Z',
      channel: 'direct',
      notes: 'Anniversary dinner — please arrange flowers',
      flagged: false,
    },
    {
      id: 'bk-003',
      reference: 'SL-240401-003',
      tourTitle: 'Princes Islands Private RIB Tour',
      tourId: 'tour-princes-rib',
      optionLabel: 'Full Day (6h)',
      customerName: 'Ahmed Al-Rashid',
      customerEmail: 'a.alrashid@corp.ae',
      status: 'pending',
      paymentStatus: 'pending',
      totalAmount: 9200,
      currency: 'TRY',
      formattedTotal: 'TRY 9,200',
      participants: [{ type: 'adult', count: 3, unitPrice: 3067 }],
      headcount: 3,
      tourDate: '2026-04-22',
      tourDateLabel: '22 Apr 2026',
      createdAt: '2026-04-11T11:55:00Z',
      createdAtLabel: '11 Apr, 11:55',
      updatedAt: '2026-04-11T11:55:00Z',
      channel: 'b2b',
      notes: 'Corporate group, invoice requested',
      flagged: false,
    },
    {
      id: 'bk-004',
      reference: 'SL-240401-004',
      tourTitle: 'Old City Photography Walk',
      tourId: 'tour-old-city-photo',
      optionLabel: 'Morning Session',
      customerName: 'Maria Rossi',
      customerEmail: 'mrossi@studio.it',
      status: 'cancelled',
      paymentStatus: 'refunded',
      totalAmount: 1800,
      currency: 'TRY',
      formattedTotal: 'TRY 1,800',
      participants: [{ type: 'adult', count: 1, unitPrice: 1800 }],
      headcount: 1,
      tourDate: '2026-04-14',
      tourDateLabel: '14 Apr 2026',
      createdAt: '2026-04-07T08:20:00Z',
      createdAtLabel: '07 Apr, 08:20',
      updatedAt: '2026-04-12T16:00:00Z',
      channel: 'direct',
      notes: 'Guest rescheduled to next month',
      flagged: false,
    },
    {
      id: 'bk-005',
      reference: 'SL-240401-005',
      tourTitle: 'Sunset Skyline Helicopter Tour',
      tourId: 'tour-sunset-helicopter',
      optionLabel: 'Shared Flight (30 min)',
      customerName: 'James Thornton',
      customerEmail: 'j.thornton@example.co.uk',
      status: 'confirmed',
      paymentStatus: 'paid',
      totalAmount: 22000,
      currency: 'TRY',
      formattedTotal: 'TRY 22,000',
      participants: [{ type: 'adult', count: 2, unitPrice: 11000 }],
      headcount: 2,
      tourDate: '2026-04-20',
      tourDateLabel: '20 Apr 2026',
      createdAt: '2026-04-08T19:44:00Z',
      createdAtLabel: '08 Apr, 19:44',
      updatedAt: '2026-04-08T19:44:00Z',
      channel: 'direct',
      notes: '',
      flagged: true,
    },
    {
      id: 'bk-006',
      reference: 'SL-240401-006',
      tourTitle: 'Bosphorus Dawn Yacht Experience',
      tourId: 'tour-bosphorus-dawn',
      optionLabel: 'Shared Deck (per person)',
      customerName: 'Kenji Nakamura',
      customerEmail: 'k.nakamura@design.jp',
      status: 'completed',
      paymentStatus: 'paid',
      totalAmount: 5600,
      currency: 'TRY',
      formattedTotal: 'TRY 5,600',
      participants: [{ type: 'adult', count: 2, unitPrice: 2800 }],
      headcount: 2,
      tourDate: '2026-04-05',
      tourDateLabel: '05 Apr 2026',
      createdAt: '2026-04-01T10:10:00Z',
      createdAtLabel: '01 Apr, 10:10',
      updatedAt: '2026-04-05T12:00:00Z',
      channel: 'direct',
      notes: '',
      flagged: false,
    },
    {
      id: 'bk-007',
      reference: 'SL-240401-007',
      tourTitle: 'Istanbul Street Food Marathon',
      tourId: 'tour-street-food',
      optionLabel: 'Small Group (max 8)',
      customerName: 'Fatima Al-Zahra',
      customerEmail: 'fatima.alzahra@gmail.com',
      status: 'confirmed',
      paymentStatus: 'paid',
      totalAmount: 3200,
      currency: 'TRY',
      formattedTotal: 'TRY 3,200',
      participants: [{ type: 'adult', count: 2, unitPrice: 1600 }],
      headcount: 2,
      tourDate: '2026-04-17',
      tourDateLabel: '17 Apr 2026',
      createdAt: '2026-04-10T16:33:00Z',
      createdAtLabel: '10 Apr, 16:33',
      updatedAt: '2026-04-10T16:33:00Z',
      channel: 'direct',
      notes: 'Nut allergy — one participant',
      flagged: false,
    },
    {
      id: 'bk-008',
      reference: 'SL-240401-008',
      tourTitle: 'Ottoman Terrace Dinner with Bosphorus View',
      tourId: 'tour-ottoman-dinner',
      optionLabel: 'Private Room (up to 10 pax)',
      customerName: 'Alexei Petrov',
      customerEmail: 'alex.petrov@company.ru',
      status: 'pending',
      paymentStatus: 'pending',
      totalAmount: 18500,
      currency: 'TRY',
      formattedTotal: 'TRY 18,500',
      participants: [{ type: 'adult', count: 8, unitPrice: 2312 }],
      headcount: 8,
      tourDate: '2026-04-25',
      tourDateLabel: '25 Apr 2026',
      createdAt: '2026-04-12T08:00:00Z',
      createdAtLabel: '12 Apr, 08:00',
      updatedAt: '2026-04-12T08:00:00Z',
      channel: 'b2b',
      notes: 'Corporate event, VIP table setup required',
      flagged: false,
    },
  ] satisfies BookingRecordBase[]
).map((record) => hydrateBookingRecord(record));

// ─── Data functions ───────────────────────────────────────────────────────────

export interface ListBookingsParams {
  page?: number;
  limit?: number;
  status?: BookingStatus | '';
  issueState?: BookingIssueFilter | '';
  query?: string;
  dateFrom?: string;
  dateTo?: string;
  channel?: string;
}

export async function listBookings(params: ListBookingsParams = {}): Promise<BookingListResponse> {
  const { page = 1, limit = 25, status, issueState, query, dateFrom, dateTo, channel } = params;

  try {
    const qs = new URLSearchParams();
    qs.set('page', String(page));
    qs.set('limit', String(limit));
    if (status) qs.set('status', status);
    if (issueState) qs.set('issueState', issueState);
    if (query) qs.set('query', query);
    if (dateFrom) qs.set('dateFrom', dateFrom);
    if (dateTo) qs.set('dateTo', dateTo);
    if (channel) qs.set('channel', channel);

    const response = await fetchAdminGateway<{
      bookings?: unknown[];
      data?: unknown[];
      pagination?: { page: number; limit: number; total: number; totalPages: number };
    }>(`/api/admin/bookings?${qs.toString()}`);

    const rawList = response.bookings ?? response.data ?? [];
    const bookings = rawList.map(mapGatewayBooking);

    return {
      bookings,
      pagination: response.pagination ?? {
        page,
        limit,
        total: bookings.length,
        totalPages: 1,
      },
    };
  } catch {
    // API not live — return filtered mock data
    let filtered = [...MOCK_BOOKINGS];

    if (status) {
      filtered = filtered.filter((b) => b.status === status);
    }

    if (issueState) {
      filtered = filtered.filter((b) => matchesBookingIssueFilter(b, issueState));
    }

    if (query) {
      const q = query.toLowerCase();
      filtered = filtered.filter(
        (b) =>
          b.tourTitle.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          b.customerEmail.toLowerCase().includes(q) ||
          b.reference.toLowerCase().includes(q)
      );
    }

    if (channel) {
      filtered = filtered.filter((b) => b.channel === channel);
    }

    if (dateFrom) {
      const fromTs = new Date(`${dateFrom}T00:00:00`).getTime();
      if (Number.isFinite(fromTs)) {
        filtered = filtered.filter((b) => new Date(b.createdAt).getTime() >= fromTs);
      }
    }

    if (dateTo) {
      const toTs = new Date(`${dateTo}T23:59:59.999`).getTime();
      if (Number.isFinite(toTs)) {
        filtered = filtered.filter((b) => new Date(b.createdAt).getTime() <= toTs);
      }
    }

    const total = filtered.length;
    const start = (page - 1) * limit;
    const end = start + limit;

    return {
      bookings: filtered.slice(start, end),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

export async function getBookingDetail(id: string): Promise<BookingDetail> {
  try {
    const raw = await fetchAdminGateway<unknown>(`/api/admin/bookings/${id}`);
    const base = mapGatewayBooking(raw);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = raw as any;

    return {
      ...base,
      customerPhone: r.customer?.phone ?? r.phone ?? '',
      customerCountry: r.customer?.country ?? r.country ?? '',
      meetingPoint: r.meetingPoint ?? r.option?.meetingPoint ?? '',
      specialRequests: r.specialRequests ?? r.notes ?? '',
      internalNotes: r.internalNotes ?? '',
      refundAmount: r.refundAmount ?? undefined,
      timeline: (r.timeline ?? []).map(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (ev: any): BookingTimelineEvent => ({
          id: ev.id ?? String(Math.random()),
          event: ev.event ?? ev.action ?? '',
          actor: ev.actor ?? ev.user ?? 'System',
          timestamp: formatDateTimeLabel(ev.createdAt ?? ev.timestamp ?? ''),
          note: ev.note ?? undefined,
        })
      ),
    };
  } catch {
    // Fallback mock
    const found = MOCK_BOOKINGS.find((b) => b.id === id) ?? MOCK_BOOKINGS[0];
    return {
      ...found,
      customerPhone: '+44 7700 900123',
      customerCountry: 'United Kingdom',
      meetingPoint: 'Kabataş Ferry Terminal, Gate 3',
      specialRequests: found.notes || 'None',
      internalNotes: '',
      timeline: [
        {
          id: 'tl-1',
          event: 'Booking created',
          actor: found.customerName,
          timestamp: found.createdAtLabel,
          note: 'Initial reservation via direct channel',
        },
        {
          id: 'tl-2',
          event: 'Payment confirmed',
          actor: 'Payment Gateway',
          timestamp: found.createdAtLabel,
          note: `${found.formattedTotal} captured successfully`,
        },
        {
          id: 'tl-3',
          event: 'Confirmation email sent',
          actor: 'System',
          timestamp: found.createdAtLabel,
          note: `Sent to ${found.customerEmail}`,
        },
      ],
    };
  }
}

export function getBookingMetrics(bookings: BookingRecord[]) {
  const confirmed = bookings.filter((b) => b.status === 'confirmed').length;
  const pending = bookings.filter((b) => b.status === 'pending').length;
  const totalRevenue = bookings
    .filter((b) => b.paymentStatus === 'paid')
    .reduce((sum, b) => sum + b.totalAmount, 0);
  const issueSummary = getBookingIssueSummary(bookings);

  return {
    totalBookings: bookings.length,
    confirmedCount: confirmed,
    pendingCount: pending,
    totalRevenue,
    formattedRevenue: formatCurrency(totalRevenue),
    ...issueSummary,
  };
}
