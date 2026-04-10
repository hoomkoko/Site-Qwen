import { z } from 'zod';

const stringArraySchema = z.array(z.string().trim().min(1)).max(24).optional().default([]);

export const meetingOverrideSchema = z
  .object({
    label: z.string().max(160).optional().default(''),
    address: z.string().max(500).optional().default(''),
    instructions: z.string().max(1000).optional().default(''),
    lat: z.number().min(-90).max(90).optional().default(0),
    lng: z.number().min(-180).max(180).optional().default(0),
    mapUrl: z.string().url().optional().nullable(),
  })
  .nullable()
  .optional();

export const pricingTierSchema = z.object({
  label: z.string().min(1).max(160),
  amount: z.number().min(0),
  kind: z.string().min(1).max(100),
  description: z.string().max(500).optional().nullable(),
});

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
  sortOrder: z.number().int().min(0).optional(),
  status: z.string().max(50).optional().default('active'),
  languages: stringArraySchema,
  timeSlots: stringArraySchema,
  summaryBullets: z.array(z.string().trim().min(1)).max(10).optional().default([]),
  availabilityNote: z.string().max(500).optional().nullable(),
  meetingOverride: meetingOverrideSchema,
  pricingTiers: z.array(pricingTierSchema).max(12).optional().default([]),
});

export const updateTourOptionSchema = createTourOptionSchema.partial();
