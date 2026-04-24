import { z } from 'zod';

const stringArraySchema = z.array(z.string().trim().min(1)).max(24).optional().default([]);
const optionalDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .optional()
  .nullable();
const weekdayCodeSchema = z.enum(['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']);

export const meetingOverrideSchema = z
  .object({
    label: z.string().max(160).optional().nullable(),
    address: z.string().max(500).optional().nullable(),
    instructions: z.string().max(1000).optional().nullable(),
    pickupOverrideEnabled: z.boolean().optional().nullable(),
    lat: z.number().min(-90).max(90).optional().nullable(),
    lng: z.number().min(-180).max(180).optional().nullable(),
    mapUrl: z.string().url().optional().nullable(),
  })
  .nullable()
  .optional();

export const pricingTierSchema = z.object({
  label: z.string().min(1).max(160),
  amount: z.number().min(0),
  kind: z.string().min(1).max(100),
  description: z.string().max(500).optional().nullable(),
  appliesTo: z.string().max(100).optional().nullable(),
  appliesToCategories: z.array(z.string().trim().min(1)).max(12).optional().default([]),
  minPartySize: z.number().int().min(0).max(5000).optional().nullable(),
  maxPartySize: z.number().int().min(0).max(5000).optional().nullable(),
  value: z.number().min(0).optional().nullable(),
  metadata: z.record(z.string(), z.unknown()).optional().nullable(),
});

export const optionScheduleWindowSchema = z.object({
  label: z.string().trim().max(120).optional().nullable(),
  startTime: z.string().trim().max(40).optional().nullable(),
  endTime: z.string().trim().max(40).optional().nullable(),
  daysOfWeek: z.array(weekdayCodeSchema).max(7).optional().default([]),
  note: z.string().trim().max(300).optional().nullable(),
});

export const optionBlackoutDateSchema = z.object({
  startDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  endDate: optionalDateSchema,
  reason: z.string().trim().max(300).optional().nullable(),
  scope: z.string().trim().max(80).optional().nullable(),
});

export const optionScheduleRulesSchema = z
  .object({
    timezone: z.string().trim().max(80).optional().nullable(),
    recurrence: z
      .object({
        label: z.string().trim().max(160).optional().nullable(),
        frequency: z
          .enum(['manual', 'daily', 'weekly', 'selected_days', 'seasonal'])
          .default('manual'),
        interval: z.number().int().min(1).max(30).optional().nullable(),
        daysOfWeek: z.array(weekdayCodeSchema).max(7).optional().default([]),
        startDate: optionalDateSchema,
        endDate: optionalDateSchema,
        bookingCutoffHours: z.number().int().min(0).max(720).optional().nullable(),
      })
      .optional()
      .nullable(),
    operatingWindows: z.array(optionScheduleWindowSchema).max(24).optional().default([]),
    blackoutDates: z.array(optionBlackoutDateSchema).max(60).optional().default([]),
  })
  .nullable()
  .optional();

export const optionCapacitySlotOverrideSchema = z.object({
  slot: z.string().trim().min(1).max(40),
  capacity: z.number().int().min(0).max(5000),
  note: z.string().trim().max(200).optional().nullable(),
});

export const optionCapacityRulesSchema = z
  .object({
    mode: z
      .enum(['inherits_tour', 'fixed_total', 'per_time_slot', 'shared_pool'])
      .default('inherits_tour'),
    minGuests: z.number().int().min(0).max(5000).optional().nullable(),
    maxGuests: z.number().int().min(0).max(5000).optional().nullable(),
    perBookingMax: z.number().int().min(0).max(5000).optional().nullable(),
    oversellBuffer: z.number().int().min(0).max(500).optional().nullable(),
    releaseWindowHours: z.number().int().min(0).max(720).optional().nullable(),
    sharedPoolKey: z.string().trim().max(120).optional().nullable(),
    waitlistEnabled: z.boolean().optional().default(false),
    slotOverrides: z.array(optionCapacitySlotOverrideSchema).max(24).optional().default([]),
  })
  .nullable()
  .optional();

export const optionPolicyOverridesSchema = z
  .object({
    cancellationMode: z.enum(['inherit', 'custom']).default('inherit'),
    freeCancelHours: z.number().int().min(0).max(720).optional().nullable(),
    partialRefundHours: z.number().int().min(0).max(720).optional().nullable(),
    partialRefundPct: z.number().int().min(0).max(100).optional().nullable(),
    noRefundHours: z.number().int().min(0).max(720).optional().nullable(),
    weatherPolicy: z.string().trim().max(1000).optional().nullable(),
    childPolicy: z.string().trim().max(1000).optional().nullable(),
    accessibilityPolicy: z.string().trim().max(1000).optional().nullable(),
    lateArrivalPolicy: z.string().trim().max(1000).optional().nullable(),
    idRequirements: z.string().trim().max(1000).optional().nullable(),
    reschedulePolicy: z.string().trim().max(1000).optional().nullable(),
    privateBookingPolicy: z.string().trim().max(1000).optional().nullable(),
  })
  .nullable()
  .optional();

export const createTourOptionSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().max(2000).optional().nullable(),
  price: z.number().min(0, 'Price must be >= 0'),
  childPrice: z.number().min(0).optional().nullable(),
  originalPrice: z.number().min(0).optional().nullable(),
  discountPct: z.number().int().min(0).max(100).optional().nullable(),
  pricingType: z.string().max(100).optional().default('PER_PERSON'),
  isPopular: z.boolean().optional().default(false),
  isDefault: z.boolean().optional().default(false),
  greetingLang: z.string().max(100).optional().nullable(),
  meetingPoint: z.string().max(500).optional().nullable(),
  cancellationHrs: z.number().int().min(0).optional().nullable(),
  reserveNowPay: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).optional().nullable(),
  status: z.string().max(50).optional().default('active'),
  languages: stringArraySchema,
  timeSlots: stringArraySchema,
  summaryBullets: z.array(z.string().trim().min(1)).max(10).optional().default([]),
  availabilityNote: z.string().max(500).optional().nullable(),
  meetingOverride: meetingOverrideSchema,
  pricingTiers: z.array(pricingTierSchema).max(12).optional().default([]),
  scheduleRules: optionScheduleRulesSchema,
  capacityRules: optionCapacityRulesSchema,
  policyOverrides: optionPolicyOverridesSchema,
  optionContent: z.unknown().optional().nullable(),
});

export const updateTourOptionSchema = createTourOptionSchema.partial();
