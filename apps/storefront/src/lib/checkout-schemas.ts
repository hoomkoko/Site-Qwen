import { z } from 'zod';

const checkoutOptionSchema = z
  .object({
    id: z.string().optional(),
    label: z.string().min(1),
    pricingType: z.string().optional(),
    cancellationHrs: z.number().int().nonnegative().optional().nullable(),
    scheduleSummary: z.string().optional().nullable(),
    capacitySummary: z.string().optional().nullable(),
    logisticsSummary: z.string().optional().nullable(),
    pickupEnabled: z.boolean().optional(),
    meetingPoint: z.string().optional().nullable(),
    languages: z.array(z.string()).optional(),
    travelerTypePricing: z.array(z.record(z.string(), z.unknown())).optional(),
    bookingQuestions: z
      .array(z.object({ question: z.string(), required: z.boolean().optional() }))
      .optional(),
  })
  .passthrough()
  .optional()
  .nullable();

export const checkoutCartItemSchema = z.object({
  cartId: z.string().optional(),
  tourId: z.string().min(1),
  adultCount: z.coerce.number().int().min(1).default(1),
  childCount: z.coerce.number().int().nonnegative().default(0),
  infantCount: z.coerce.number().int().nonnegative().default(0),
  hours: z.coerce.number().int().nonnegative().default(0),
  pricingType: z.string().default('PER_PERSON'),
  date: z.string().optional().nullable(),
  time: z.string().optional().nullable(),
  language: z.string().optional().nullable(),
  option: checkoutOptionSchema,
  addons: z.array(z.string()).optional(),
  bookingAnswers: z.record(z.string(), z.string()).optional(),
});

export const addToCartCheckoutSchema = checkoutCartItemSchema.extend({
  adultCount: z.coerce.number().int().nonnegative().default(1),
});

const checkoutContactSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().max(100).optional().default(''),
  email: z.string().email('A valid email is required'),
  phone: z
    .string()
    .min(3, 'Phone number is too short')
    .max(30)
    .refine(
      (val) => {
        const match = val.match(/^(\+\d{1,4})\s+(.+)$/);
        const raw = match ? match[2] : val;
        const digits = raw.replace(/\D/g, '');
        return digits.length >= 7 && digits.length <= 15;
      },
      { message: 'Phone number does not match the expected format for the selected country' }
    ),
});

export const createCheckoutBookingSchema = checkoutCartItemSchema
  .extend({
    promoCode: z.string().max(50).optional(),
  })
  .merge(checkoutContactSchema);

export const createCheckoutOrderSchema = z
  .object({
    cartItems: z.array(checkoutCartItemSchema).min(1, 'Cart cannot be empty'),
    promoCode: z.string().max(50).optional(),
  })
  .merge(checkoutContactSchema);

export const initializeCheckoutPaymentSchema = z
  .object({
    cartItems: z.array(checkoutCartItemSchema).min(1, 'Cart cannot be empty'),
    promoCode: z.string().max(50).optional(),
    promoDiscount: z.coerce.number().nonnegative().optional(),
  })
  .merge(checkoutContactSchema);
