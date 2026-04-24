export interface TourOptionMeetingOverride {
  label: string;
  address: string;
  instructions: string;
  lat: number;
  lng: number;
  mapUrl?: string | null;
}

export interface TourOptionPricingTier {
  label: string;
  amount: number;
  kind: string;
  description?: string | null;
}

export interface TourOptionScheduleWindow {
  label: string;
  startTime?: string | null;
  endTime?: string | null;
  daysOfWeek: string[];
  note?: string | null;
}

export interface TourOptionBlackoutDate {
  startDate: string;
  endDate?: string | null;
  reason?: string | null;
  scope?: string | null;
}

export interface TourOptionScheduleRules {
  timezone?: string | null;
  recurrence?: {
    label?: string | null;
    frequency: 'manual' | 'daily' | 'weekly' | 'selected_days' | 'seasonal';
    interval?: number | null;
    daysOfWeek: string[];
    startDate?: string | null;
    endDate?: string | null;
    bookingCutoffHours?: number | null;
  } | null;
  operatingWindows: TourOptionScheduleWindow[];
  blackoutDates: TourOptionBlackoutDate[];
}

export interface TourOptionCapacitySlotOverride {
  slot: string;
  capacity: number;
  note?: string | null;
}

export interface TourOptionCapacityRules {
  mode: 'inherits_tour' | 'fixed_total' | 'per_time_slot' | 'shared_pool';
  minGuests?: number | null;
  maxGuests?: number | null;
  perBookingMax?: number | null;
  oversellBuffer?: number | null;
  releaseWindowHours?: number | null;
  sharedPoolKey?: string | null;
  waitlistEnabled: boolean;
  slotOverrides: TourOptionCapacitySlotOverride[];
}

export interface TourOptionPolicyOverrides {
  cancellationMode: 'inherit' | 'custom';
  freeCancelHours?: number | null;
  partialRefundHours?: number | null;
  partialRefundPct?: number | null;
  noRefundHours?: number | null;
  weatherPolicy?: string | null;
  childPolicy?: string | null;
  accessibilityPolicy?: string | null;
  lateArrivalPolicy?: string | null;
  idRequirements?: string | null;
  reschedulePolicy?: string | null;
  privateBookingPolicy?: string | null;
}

export interface AdminTourOption {
  id: string;
  tourId: string;
  title: string;
  description: string | null;
  price: number;
  childPrice: number | null;
  originalPrice: number | null;
  discountPct: number | null;
  pricingType: string;
  isPopular: boolean;
  isDefault: boolean;
  greetingLang: string | null;
  meetingPoint: string | null;
  cancellationHrs: number | null;
  reserveNowPay: boolean;
  sortOrder: number;
  status: string;
  languages: string[];
  timeSlots: string[];
  summaryBullets: string[];
  availabilityNote: string | null;
  meetingOverride: TourOptionMeetingOverride | null;
  pricingTiers: TourOptionPricingTier[];
  scheduleRules: TourOptionScheduleRules | null;
  capacityRules: TourOptionCapacityRules | null;
  policyOverrides: TourOptionPolicyOverrides | null;
  createdAt?: string;
  updatedAt?: string;
}

export type TourOptionDraft = Omit<AdminTourOption, 'id' | 'tourId' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export function createEmptyOptionDraft(): TourOptionDraft {
  return {
    title: '',
    description: '',
    price: 0,
    childPrice: null,
    originalPrice: null,
    discountPct: null,
    pricingType: 'PER_PERSON',
    isPopular: false,
    isDefault: false,
    greetingLang: '',
    meetingPoint: '',
    cancellationHrs: null,
    reserveNowPay: true,
    sortOrder: 0,
    status: 'active',
    languages: [],
    timeSlots: [],
    summaryBullets: [],
    availabilityNote: '',
    meetingOverride: null,
    pricingTiers: [],
    scheduleRules: null,
    capacityRules: null,
    policyOverrides: null,
  };
}

export function normalizeOptionDraft(
  option?: Partial<AdminTourOption> | null,
  fallbackSortOrder = 0
): TourOptionDraft {
  const empty = createEmptyOptionDraft();
  const meetingOverride = option?.meetingOverride;
  const scheduleRules = option?.scheduleRules;
  const capacityRules = option?.capacityRules;
  const policyOverrides = option?.policyOverrides;

  return {
    ...empty,
    ...option,
    id: option?.id,
    description: option?.description ?? '',
    childPrice: option?.childPrice ?? null,
    originalPrice: option?.originalPrice ?? null,
    discountPct: option?.discountPct ?? null,
    greetingLang: option?.greetingLang ?? '',
    meetingPoint: option?.meetingPoint ?? '',
    cancellationHrs: option?.cancellationHrs ?? null,
    sortOrder: option?.sortOrder ?? fallbackSortOrder,
    status: option?.status ?? 'active',
    languages: Array.isArray(option?.languages) ? option.languages.filter(Boolean) : [],
    timeSlots: Array.isArray(option?.timeSlots) ? option.timeSlots.filter(Boolean) : [],
    summaryBullets: Array.isArray(option?.summaryBullets)
      ? option.summaryBullets.filter(Boolean)
      : [],
    availabilityNote: option?.availabilityNote ?? '',
    meetingOverride: meetingOverride
      ? {
          label: meetingOverride.label ?? '',
          address: meetingOverride.address ?? '',
          instructions: meetingOverride.instructions ?? '',
          lat: Number(meetingOverride.lat ?? 0) || 0,
          lng: Number(meetingOverride.lng ?? 0) || 0,
          mapUrl: meetingOverride.mapUrl ?? '',
        }
      : null,
    pricingTiers: Array.isArray(option?.pricingTiers)
      ? option.pricingTiers.map((tier) => ({
          label: tier.label ?? '',
          amount: Number(tier.amount ?? 0) || 0,
          kind: tier.kind ?? 'custom',
          description: tier.description ?? '',
        }))
      : [],
    scheduleRules: scheduleRules
      ? {
          timezone: scheduleRules.timezone ?? '',
          recurrence: scheduleRules.recurrence
            ? {
                label: scheduleRules.recurrence.label ?? '',
                frequency: scheduleRules.recurrence.frequency ?? 'manual',
                interval: scheduleRules.recurrence.interval ?? null,
                daysOfWeek: Array.isArray(scheduleRules.recurrence.daysOfWeek)
                  ? scheduleRules.recurrence.daysOfWeek.filter(Boolean)
                  : [],
                startDate: scheduleRules.recurrence.startDate ?? '',
                endDate: scheduleRules.recurrence.endDate ?? '',
                bookingCutoffHours: scheduleRules.recurrence.bookingCutoffHours ?? null,
              }
            : null,
          operatingWindows: Array.isArray(scheduleRules.operatingWindows)
            ? scheduleRules.operatingWindows.map((window) => ({
                label: window.label ?? '',
                startTime: window.startTime ?? '',
                endTime: window.endTime ?? '',
                daysOfWeek: Array.isArray(window.daysOfWeek)
                  ? window.daysOfWeek.filter(Boolean)
                  : [],
                note: window.note ?? '',
              }))
            : [],
          blackoutDates: Array.isArray(scheduleRules.blackoutDates)
            ? scheduleRules.blackoutDates.map((date) => ({
                startDate: date.startDate ?? '',
                endDate: date.endDate ?? '',
                reason: date.reason ?? '',
                scope: date.scope ?? '',
              }))
            : [],
        }
      : null,
    capacityRules: capacityRules
      ? {
          mode: capacityRules.mode ?? 'inherits_tour',
          minGuests: capacityRules.minGuests ?? null,
          maxGuests: capacityRules.maxGuests ?? null,
          perBookingMax: capacityRules.perBookingMax ?? null,
          oversellBuffer: capacityRules.oversellBuffer ?? null,
          releaseWindowHours: capacityRules.releaseWindowHours ?? null,
          sharedPoolKey: capacityRules.sharedPoolKey ?? '',
          waitlistEnabled: capacityRules.waitlistEnabled ?? false,
          slotOverrides: Array.isArray(capacityRules.slotOverrides)
            ? capacityRules.slotOverrides.map((override) => ({
                slot: override.slot ?? '',
                capacity: Number(override.capacity ?? 0) || 0,
                note: override.note ?? '',
              }))
            : [],
        }
      : null,
    policyOverrides: policyOverrides
      ? {
          cancellationMode: policyOverrides.cancellationMode ?? 'inherit',
          freeCancelHours: policyOverrides.freeCancelHours ?? null,
          partialRefundHours: policyOverrides.partialRefundHours ?? null,
          partialRefundPct: policyOverrides.partialRefundPct ?? null,
          noRefundHours: policyOverrides.noRefundHours ?? null,
          weatherPolicy: policyOverrides.weatherPolicy ?? '',
          childPolicy: policyOverrides.childPolicy ?? '',
          accessibilityPolicy: policyOverrides.accessibilityPolicy ?? '',
          lateArrivalPolicy: policyOverrides.lateArrivalPolicy ?? '',
          idRequirements: policyOverrides.idRequirements ?? '',
          reschedulePolicy: policyOverrides.reschedulePolicy ?? '',
          privateBookingPolicy: policyOverrides.privateBookingPolicy ?? '',
        }
      : null,
  };
}

export function serializeOptionDraft(draft: TourOptionDraft) {
  return {
    title: draft.title.trim(),
    description: draft.description?.trim() || null,
    price: Number(draft.price) || 0,
    childPrice: draft.childPrice !== null ? Number(draft.childPrice) || 0 : null,
    originalPrice: draft.originalPrice !== null ? Number(draft.originalPrice) || 0 : null,
    discountPct: draft.discountPct !== null ? Number(draft.discountPct) || 0 : null,
    pricingType: draft.pricingType,
    isPopular: Boolean(draft.isPopular),
    isDefault: Boolean(draft.isDefault),
    greetingLang: draft.greetingLang?.trim() || null,
    meetingPoint: draft.meetingPoint?.trim() || null,
    cancellationHrs: draft.cancellationHrs !== null ? Number(draft.cancellationHrs) || 0 : null,
    reserveNowPay: Boolean(draft.reserveNowPay),
    sortOrder: draft.sortOrder,
    status: draft.status,
    languages: draft.languages.filter(Boolean),
    timeSlots: draft.timeSlots.filter(Boolean),
    summaryBullets: draft.summaryBullets.filter(Boolean),
    availabilityNote: draft.availabilityNote?.trim() || null,
    meetingOverride:
      draft.meetingOverride &&
      (draft.meetingOverride.label ||
        draft.meetingOverride.address ||
        draft.meetingOverride.instructions ||
        draft.meetingOverride.lat ||
        draft.meetingOverride.lng ||
        draft.meetingOverride.mapUrl)
        ? {
            label: draft.meetingOverride.label.trim(),
            address: draft.meetingOverride.address.trim(),
            instructions: draft.meetingOverride.instructions.trim(),
            lat: Number(draft.meetingOverride.lat ?? 0) || 0,
            lng: Number(draft.meetingOverride.lng ?? 0) || 0,
            mapUrl: draft.meetingOverride.mapUrl?.trim() || null,
          }
        : null,
    pricingTiers: draft.pricingTiers
      .filter((tier) => tier.label.trim())
      .map((tier) => ({
        label: tier.label.trim(),
        amount: Number(tier.amount) || 0,
        kind: tier.kind.trim() || 'custom',
        description: tier.description?.trim() || null,
      })),
    scheduleRules:
      draft.scheduleRules &&
      (draft.scheduleRules.timezone ||
        draft.scheduleRules.recurrence ||
        draft.scheduleRules.operatingWindows.length ||
        draft.scheduleRules.blackoutDates.length)
        ? {
            timezone: draft.scheduleRules.timezone?.trim() || null,
            recurrence: draft.scheduleRules.recurrence
              ? {
                  label: draft.scheduleRules.recurrence.label?.trim() || null,
                  frequency: draft.scheduleRules.recurrence.frequency ?? 'manual',
                  interval:
                    draft.scheduleRules.recurrence.interval !== null
                      ? Number(draft.scheduleRules.recurrence.interval) || 1
                      : null,
                  daysOfWeek: draft.scheduleRules.recurrence.daysOfWeek.filter(Boolean),
                  startDate: draft.scheduleRules.recurrence.startDate?.trim() || null,
                  endDate: draft.scheduleRules.recurrence.endDate?.trim() || null,
                  bookingCutoffHours:
                    draft.scheduleRules.recurrence.bookingCutoffHours !== null
                      ? Number(draft.scheduleRules.recurrence.bookingCutoffHours) || 0
                      : null,
                }
              : null,
            operatingWindows: draft.scheduleRules.operatingWindows
              .map((window, index) => {
                const label = window.label.trim();
                const startTime = window.startTime?.trim() || null;
                const endTime = window.endTime?.trim() || null;
                const daysOfWeek = window.daysOfWeek.filter(Boolean);
                const note = window.note?.trim() || null;
                if (!label && !startTime && !endTime && daysOfWeek.length === 0 && !note) {
                  return null;
                }

                return {
                  label: label || `Window ${index + 1}`,
                  startTime,
                  endTime,
                  daysOfWeek,
                  note,
                };
              })
              .filter((window): window is NonNullable<typeof window> => Boolean(window)),
            blackoutDates: draft.scheduleRules.blackoutDates
              .filter((blackout) => blackout.startDate.trim())
              .map((blackout) => ({
                startDate: blackout.startDate.trim(),
                endDate: blackout.endDate?.trim() || null,
                reason: blackout.reason?.trim() || null,
                scope: blackout.scope?.trim() || null,
              })),
          }
        : null,
    capacityRules:
      draft.capacityRules &&
      (draft.capacityRules.mode !== 'inherits_tour' ||
        draft.capacityRules.minGuests !== null ||
        draft.capacityRules.maxGuests !== null ||
        draft.capacityRules.perBookingMax !== null ||
        draft.capacityRules.oversellBuffer !== null ||
        draft.capacityRules.releaseWindowHours !== null ||
        draft.capacityRules.sharedPoolKey ||
        draft.capacityRules.waitlistEnabled ||
        draft.capacityRules.slotOverrides.length)
        ? {
            mode: draft.capacityRules.mode ?? 'inherits_tour',
            minGuests:
              draft.capacityRules.minGuests !== null
                ? Number(draft.capacityRules.minGuests) || 0
                : null,
            maxGuests:
              draft.capacityRules.maxGuests !== null
                ? Number(draft.capacityRules.maxGuests) || 0
                : null,
            perBookingMax:
              draft.capacityRules.perBookingMax !== null
                ? Number(draft.capacityRules.perBookingMax) || 0
                : null,
            oversellBuffer:
              draft.capacityRules.oversellBuffer !== null
                ? Number(draft.capacityRules.oversellBuffer) || 0
                : null,
            releaseWindowHours:
              draft.capacityRules.releaseWindowHours !== null
                ? Number(draft.capacityRules.releaseWindowHours) || 0
                : null,
            sharedPoolKey: draft.capacityRules.sharedPoolKey?.trim() || null,
            waitlistEnabled: Boolean(draft.capacityRules.waitlistEnabled),
            slotOverrides: draft.capacityRules.slotOverrides
              .filter((override) => override.slot.trim())
              .map((override) => ({
                slot: override.slot.trim(),
                capacity: Number(override.capacity) || 0,
                note: override.note?.trim() || null,
              })),
          }
        : null,
    policyOverrides:
      draft.policyOverrides &&
      (draft.policyOverrides.cancellationMode === 'custom' ||
        draft.policyOverrides.freeCancelHours !== null ||
        draft.policyOverrides.partialRefundHours !== null ||
        draft.policyOverrides.partialRefundPct !== null ||
        draft.policyOverrides.noRefundHours !== null ||
        draft.policyOverrides.weatherPolicy ||
        draft.policyOverrides.childPolicy ||
        draft.policyOverrides.accessibilityPolicy ||
        draft.policyOverrides.lateArrivalPolicy ||
        draft.policyOverrides.idRequirements ||
        draft.policyOverrides.reschedulePolicy ||
        draft.policyOverrides.privateBookingPolicy)
        ? {
            cancellationMode: draft.policyOverrides.cancellationMode ?? 'inherit',
            freeCancelHours:
              draft.policyOverrides.freeCancelHours !== null
                ? Number(draft.policyOverrides.freeCancelHours) || 0
                : null,
            partialRefundHours:
              draft.policyOverrides.partialRefundHours !== null
                ? Number(draft.policyOverrides.partialRefundHours) || 0
                : null,
            partialRefundPct:
              draft.policyOverrides.partialRefundPct !== null
                ? Number(draft.policyOverrides.partialRefundPct) || 0
                : null,
            noRefundHours:
              draft.policyOverrides.noRefundHours !== null
                ? Number(draft.policyOverrides.noRefundHours) || 0
                : null,
            weatherPolicy: draft.policyOverrides.weatherPolicy?.trim() || null,
            childPolicy: draft.policyOverrides.childPolicy?.trim() || null,
            accessibilityPolicy: draft.policyOverrides.accessibilityPolicy?.trim() || null,
            lateArrivalPolicy: draft.policyOverrides.lateArrivalPolicy?.trim() || null,
            idRequirements: draft.policyOverrides.idRequirements?.trim() || null,
            reschedulePolicy: draft.policyOverrides.reschedulePolicy?.trim() || null,
            privateBookingPolicy: draft.policyOverrides.privateBookingPolicy?.trim() || null,
          }
        : null,
  };
}

export function getOptionReadiness(draft: TourOptionDraft) {
  const hasStructuredSchedule = Boolean(
    draft.scheduleRules?.operatingWindows?.length ||
    draft.scheduleRules?.blackoutDates?.length ||
    draft.scheduleRules?.recurrence
  );
  const hasCapacityModel = Boolean(
    draft.capacityRules &&
    (draft.capacityRules.mode !== 'inherits_tour' ||
      draft.capacityRules.slotOverrides.length ||
      draft.capacityRules.maxGuests !== null)
  );
  const checks = [
    { label: 'Title', pass: draft.title.trim().length > 0 },
    { label: 'Adult price', pass: Number(draft.price) > 0 },
    { label: 'Description', pass: (draft.description?.trim().length ?? 0) > 0 },
    { label: 'Language setup', pass: draft.languages.length > 0 || !!draft.greetingLang?.trim() },
    { label: 'Schedule', pass: draft.timeSlots.length > 0 || hasStructuredSchedule },
    { label: 'Capacity', pass: hasCapacityModel },
    {
      label: 'Merchandising bullets',
      pass: draft.summaryBullets.filter((item) => item.trim().length > 0).length > 0,
    },
  ];

  const passed = checks.filter((item) => item.pass).length;
  return {
    score: Math.round((passed / checks.length) * 100),
    checks,
  };
}
