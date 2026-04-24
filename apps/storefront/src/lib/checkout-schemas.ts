import { z } from 'zod';
import { checkoutPhoneSchema } from '@/lib/phone-validation';

const checkoutOptionSchema = z
  .object({
    id: z.string().optional(),
    label: z.string().min(1),
    pricingType: z.string().optional(),
    price: z.number().nonnegative().optional(),
    childPrice: z.number().nonnegative().optional().nullable(),
    infantPrice: z.number().nonnegative().optional().nullable(),
    discountPct: z.number().min(0).max(100).optional().nullable(),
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
    pickupGeofence: z.unknown().optional().nullable(),
  })
  .passthrough()
  .optional()
  .nullable();

export const checkoutCartItemSchema = z.object({
  cartId: z.string().optional(),
  tourId: z.string().min(1),
  adultCount: z.coerce.number().int().nonnegative().default(1),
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
  phone: checkoutPhoneSchema,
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
