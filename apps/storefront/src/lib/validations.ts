import { z } from 'zod';
import { NextResponse } from 'next/server';
import { adminRoleValues } from '@sealand/auth';

// ─── Common Schemas ───────────────────────────────────────────

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  cursor: z.string().optional(),
});

export const idParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});

export const slugParamSchema = z.object({
  slug: z.string().min(1, 'Slug is required'),
});

// ─── Auth Schemas ───────────────────────────────────────────

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'At least one uppercase letter required')
  .regex(/[a-z]/, 'At least one lowercase letter required')
  .regex(/[0-9]/, 'At least one digit required');

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  captchaToken: z.string().optional(),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Enter a valid email address'),
  password: passwordSchema,
  phone: z.string().optional(),
  captchaToken: z.string().optional(),
  referralCode: z.string().max(20).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  captchaToken: z.string().optional(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  newPassword: passwordSchema,
});

// ─── Tour Schemas ───────────────────────────────────────────

export const tourFilterSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  cursor: z.string().optional(),
  category: z.string().optional(),
  location: z.string().optional(),
  search: z.string().max(200).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  minDuration: z.coerce.number().nonnegative().optional(),
  maxDuration: z.coerce.number().nonnegative().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  dateFrom: z.string().date().optional(),
  dateTo: z.string().date().optional(),
  sort: z.enum(['price_asc', 'price_desc', 'rating', 'newest', 'most_booked']).default('newest'),
  fields: z.enum(['light', 'full']).default('full'),
});

const tourStatusEnum = z.enum(['active', 'inactive', 'draft']);
const mediaUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value.length === 0 ||
      /^https?:\/\//i.test(value) ||
      value.startsWith('//') ||
      value.startsWith('/') ||
      value.startsWith('./') ||
      value.startsWith('../') ||
      value.startsWith('public/'),
    'Use a valid URL or media asset path.'
  );

export const createTourSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(300),
  // Super-admin creates draft tour shells before option pricing exists.
  price: z.coerce.number().nonnegative('Price must be a non-negative number').default(0),
  slug: z.string().max(300).optional(),
  status: tourStatusEnum.default('active'),
  subtitle: z.string().max(500).optional().nullable(),
  description: z.string().max(10000).optional().nullable(),
  videoUrl: mediaUrlSchema.optional().nullable(),
  verticalVideo: mediaUrlSchema.optional().nullable(),
  durationText: z.string().max(200).optional().nullable(),
  durationHours: z.number().nonnegative().optional().nullable(),
  currency: z.string().max(10).default('TRY'),
  capacity: z.number().int().positive().max(500).default(20),
  mainImage: z.string().optional().nullable(),
  sideImages: z.array(z.string()).optional(),
  images: z.array(z.string()).optional(),
  gallery: z.array(z.string()).optional(),
  badge: z.string().max(100).optional().nullable(),
  customTag: z.string().max(100).optional().nullable(),
  highlights: z.array(z.string()).optional(),
  includes: z.array(z.string()).optional(),
  excludes: z.array(z.string()).optional(),
  importantInfo: z.array(z.string()).optional(),
  itinerary: z
    .unknown()
    .optional()
    .refine(
      (val) => val === undefined || val === null || JSON.stringify(val).length < 100_000,
      'Itinerary JSON too large (max 100KB)'
    ),
  bookingQuestions: z
    .unknown()
    .optional()
    .refine(
      (val) => val === undefined || val === null || JSON.stringify(val).length < 50_000,
      'Booking questions JSON too large (max 50KB)'
    ),
  addons: z.unknown().optional(),
  guideInfo: z
    .unknown()
    .optional()
    .refine(
      (val) => val === undefined || val === null || JSON.stringify(val).length < 50_000,
      'Guide info JSON too large (max 50KB)'
    ),
  meetingInfo: z
    .unknown()
    .optional()
    .refine(
      (val) => val === undefined || val === null || JSON.stringify(val).length < 50_000,
      'Meeting info JSON too large (max 50KB)'
    ),
  tourContent: z
    .unknown()
    .optional()
    .refine(
      (val) => val === undefined || val === null || JSON.stringify(val).length < 100_000,
      'Tour content JSON too large (max 100KB)'
    ),
  durationParams: z
    .unknown()
    .optional()
    .refine(
      (val) => val === undefined || val === null || JSON.stringify(val).length < 10_000,
      'Duration params JSON too large (max 10KB)'
    ),
  pricingType: z.string().default('PER_PERSON'),
  adultPrice: z.number().nonnegative().optional().nullable(),
  adultDiscount: z.number().nonnegative().optional().nullable(),
  childPrice: z.number().nonnegative().optional().nullable(),
  childDiscount: z.number().nonnegative().optional().nullable(),
  infantPrice: z.number().nonnegative().optional().nullable(),
  infantDiscount: z.number().nonnegative().optional().nullable(),
  basePriceDiscount: z.number().nonnegative().optional().nullable(),
  otaPrice: z.number().nonnegative().optional().nullable(),
  isGroupPackage: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  packageTourIds: z.array(z.string()).optional(),
  comboDiscount: z.number().nonnegative().optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  locationId: z.string().optional().nullable(),
  destinationId: z.string().optional().nullable(),
});

export const updateTourSchema = createTourSchema.partial();

// ─── Booking Schemas ────────────────────────────────────────

export const createBookingSchema = z.object({
  tourId: z.string().min(1, 'Tour ID is required'),
  adultCount: z.coerce.number().int().min(1, 'At least 1 adult required').default(1),
  childCount: z.coerce.number().int().nonnegative().default(0),
});

export const updateBookingSchema = z.object({
  status: z
    .enum(['PENDING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED'])
    .optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'REFUNDED', 'FAILED', 'EXPIRED']).optional(),
  rescheduleDate: z.string().optional(),
  iyzicoToken: z.string().optional(),
  iyzicoPaymentId: z.string().optional(),
});

// ─── Review Schemas ─────────────────────────────────────────

const RATING_CATEGORIES = [
  'QUALITY',
  'VALUE',
  'GUIDE',
  'MEETING_POINT',
  'ITINERARY',
  'DIFFICULTY',
] as const;

export const createReviewSchema = z.object({
  tourId: z.string().cuid('Invalid tour ID'),
  bookingId: z.string().cuid('Invalid booking ID').optional().nullable(),
  content: z
    .string()
    .min(10, 'Review must be at least 10 characters')
    .max(1000, 'Review cannot exceed 1000 characters'),
  ratings: z
    .record(
      z.enum(RATING_CATEGORIES),
      z
        .number()
        .int()
        .min(1, 'Rating must be between 1 and 5')
        .max(5, 'Rating must be between 1 and 5')
    )
    .refine(
      (r) => RATING_CATEGORIES.every((cat) => cat in r),
      'All 6 rating categories required (QUALITY, VALUE, GUIDE, MEETING_POINT, ITINERARY, DIFFICULTY)'
    ),
  language: z.string().max(5).optional().nullable(),
});

export const updateReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  comment: z.string().max(5000).optional().nullable(),
  photos: z.array(z.string().max(700000)).max(3).optional(),
  isApproved: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  adminReply: z.string().max(5000).optional().nullable(),
  moderationState: z.enum(['approved', 'pending', 'rejected', 'hidden']).optional(),
});

// ─── Post/Blog Schemas ──────────────────────────────────────

export const createPostSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(300),
  slug: z.string().max(300).optional(),
  content: z
    .unknown()
    .optional()
    .refine(
      (val) => val === undefined || val === null || JSON.stringify(val).length < 500_000,
      'Post content JSON too large (max 500KB)'
    ),
  status: z.enum(['draft', 'published']).default('draft'),
  image: z.string().optional().nullable(),
  date: z.string().optional(),
  categories: z.array(z.string()).optional(),
  isCornerstone: z.boolean().default(false),
  metaDescription: z.string().max(500).optional().nullable(),
  focusKeyphrase: z.string().optional().nullable(),
  canonicalUrl: z.string().url('Canonical URL must be a valid absolute URL').optional().nullable(),
  ogImage: z.string().optional().nullable(),
  seoScore: z.string().optional().nullable(),
  readability: z.string().optional().nullable(),
});

export const updatePostSchema = createPostSchema.partial().extend({
  outgoingLinks: z.number().int().optional(),
  incomingLinks: z.number().int().optional(),
});

// ─── Contact Schema ──────────────────────────────────────────

export const contactSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(200),
  email: z.string().email('Enter a valid email address').max(254),
  subject: z.string().min(3, 'Subject must be at least 3 characters').max(300),
  message: z.string().min(10, 'Message must be at least 10 characters').max(10000),
  phone: z.string().max(30).optional().nullable(),
  captchaToken: z.string().optional(),
});

// ─── Newsletter Schema ──────────────────────────────────────

export const newsletterSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

// ─── PromoCode Validate Schema ──────────────────────────────

export const promoValidateSchema = z.object({
  code: z.string().min(1, 'Promo code is required'),
  subtotal: z.number().nonnegative().default(0),
});

// ─── Profile Schema ─────────────────────────────────────────

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  email: z.string().email().max(254).optional(),
  phone: z.string().max(30).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  image: z.string().max(500).optional().nullable(),
});

// ─── Cart Schema ────────────────────────────────────────────
// Note: addToCart validation uses addToCartCheckoutSchema from checkout-schemas.ts

export const updateCartSchema = z.object({
  id: z.string().min(1, 'Item ID is required'),
  adultCount: z.coerce.number().int().nonnegative().optional(),
  childCount: z.coerce.number().int().nonnegative().optional(),
});

// ─── Wishlist Schema ────────────────────────────────────────

export const wishlistSchema = z.object({
  tourId: z.string().min(1, 'Tour ID is required'),
});

// ─── Category Schema ────────────────────────────────────────

const categoryColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex value');

export const createCategorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  slug: z.string().max(100).optional(),
  color: categoryColorSchema.optional().nullable(),
  image: z.string().max(500).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  isVisible: z.boolean().optional().default(true),
  orderIndex: z.number().int().nonnegative().optional().default(0),
});

export const updateCategorySchema = createCategorySchema.partial();

// ─── Location Schema ────────────────────────────────────────

const locationSlugSchema = z
  .string()
  .trim()
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must use lowercase letters, numbers, and hyphens');

function hasCoordinateValue(value: number | null | undefined) {
  return value !== undefined && value !== null;
}

const locationSchemaBase = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  slug: locationSlugSchema.optional(),
  image: z.string().optional().nullable(),
  country: z.string().trim().min(2).max(100).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  timezone: z.string().max(100).optional().nullable(),
});

export const createLocationSchema = locationSchemaBase.refine(
  ({ latitude, longitude }) => hasCoordinateValue(latitude) === hasCoordinateValue(longitude),
  {
    message: 'Latitude and longitude must be provided together',
    path: ['latitude'],
  }
);

export const updateLocationSchema = locationSchemaBase
  .partial()
  .refine(
    ({ latitude, longitude }) => hasCoordinateValue(latitude) === hasCoordinateValue(longitude),
    {
      message: 'Latitude and longitude must be provided together',
      path: ['latitude'],
    }
  );

// ─── Destination Schema ─────────────────────────────────────

export const createDestinationSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  slug: z.string().trim().max(120).optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  image: z.string().optional().nullable(),
  tourCount: z.string().optional().nullable(),
  langKey: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
  isTop: z.boolean().optional().default(true),
  metadata: z.record(z.string(), z.unknown()).optional().nullable(),
  orderIndex: z.number().int().nonnegative().default(0),
});

export const updateDestinationSchema = createDestinationSchema.partial();

// ─── Availability Schema ────────────────────────────────────

export const availabilityQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format: YYYY-MM-DD'),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format: YYYY-MM-DD'),
});

// ─── CancellationPolicy Schema ──────────────────────────────

export const cancellationPolicySchema = z.object({
  freeCancelHours: z.number().int().min(0).max(720).default(48),
  partialHours: z.number().int().min(0).max(720).default(24),
  partialRefund: z.number().min(0).max(100).default(50),
  noRefundHours: z.number().int().min(0).max(720).default(12),
});

// ─── Guest Checkout Schema ──────────────────────────────────

export const guestCheckoutSchema = z.object({
  guestEmail: z.string().email('Enter a valid email address'),
  guestName: z.string().min(2, 'Name must be at least 2 characters').max(100),
  guestPhone: z.string().regex(/^\+?[\d\s\-()\\.]{{7,20}}$/, 'Enter a valid phone number'),
  cartItems: z
    .array(
      z.object({
        tourId: z.string().min(1),
        adultCount: z.coerce.number().int().positive().optional(),
        childCount: z.coerce.number().int().nonnegative().optional(),
      })
    )
    .min(1, 'Cart cannot be empty'),
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(5, 'Phone must be at least 5 characters').max(30),
  promoCode: z.string().max(50).optional(),
});

// ─── Payment Schema ─────────────────────────────────────────

export const initializePaymentSchema = z.object({
  cartItems: z
    .array(
      z.object({
        tourId: z.string().min(1),
        adultCount: z.coerce.number().int().positive().optional(),
        childCount: z.coerce.number().int().nonnegative().optional(),
      })
    )
    .min(1, 'Cart cannot be empty'),
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(5, 'Phone must be at least 5 characters').max(30),
  promoCode: z.string().max(50).optional(),
});

// ─── Admin User Update ──────────────────────────────────────

export const adminUpdateUserSchema = z.object({
  role: z.enum(adminRoleValues).optional(),
});

// ─── Gallery Schema ─────────────────────────────────────────

export const createGallerySchema = z.object({
  url: z.string().min(1, 'URL is required'),
  mediaType: z.enum(['IMAGE', 'VIDEO', 'YOUTUBE_LINK']).default('IMAGE'),
  alt: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  orderIndex: z.number().int().nonnegative().default(0),
  author: z.string().optional().nullable(),
  width: z.number().int().positive().optional().nullable(),
  height: z.number().int().positive().optional().nullable(),
  fileSize: z.number().int().nonnegative().optional().nullable(),
  mimeType: z.string().max(120).optional().nullable(),
  uploadSource: z.string().max(120).optional().nullable(),
  aspectRatio: z.number().positive().optional().nullable(),
  aspectLabel: z.string().max(60).optional().nullable(),
  dominantOrientation: z.string().max(40).optional().nullable(),
  contentHash: z.string().max(128).optional().nullable(),
  perceptualHash: z.string().max(64).optional().nullable(),
  automation: z.record(z.string(), z.unknown()).optional().nullable(),
  isDeleted: z.boolean().optional(),
  deletedAt: z.string().optional().nullable(),
});

export const updateGallerySchema = createGallerySchema.partial();

// ─── Validation Helper ───────────────────────────────────────

/**
 * Validates a request body against a Zod schema.
 * Returns a 400 response on failure or the parsed data on success.
 */
export function validateBody<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; response: NextResponse } {
  const result = schema.safeParse(data);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return {
      success: false,
      response: NextResponse.json(
        {
          error: errors[0]?.message ?? 'Validation error',
          details: errors,
        },
        { status: 400 }
      ),
    };
  }
  return { success: true, data: result.data };
}

/**
 * Validates URL query parameters against a Zod schema.
 */
export function validateQuery<T>(
  schema: z.ZodSchema<T>,
  searchParams: URLSearchParams
): { success: true; data: T } | { success: false; response: NextResponse } {
  const params: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return validateBody(schema, params);
}

// ─── Review Photo Schema ─────────────────────────────────────

export const MAX_REVIEW_PHOTOS = 5;
export const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/webp', 'image/avif'];

export const uploadReviewPhotoSchema = z.object({
  reviewId: z.string().cuid('Invalid review ID'),
  files: z
    .array(z.instanceof(File))
    .max(MAX_REVIEW_PHOTOS, `Max ${MAX_REVIEW_PHOTOS} photos allowed`)
    .refine((files) => files.every((f) => f.size <= MAX_PHOTO_SIZE), 'Each file must be max 5MB')
    .refine(
      (files) => files.every((f) => ALLOWED_PHOTO_TYPES.includes(f.type)),
      'Only JPEG, WebP, AVIF formats allowed'
    ),
});

// ─── Loyalty Schema ─────────────────────────────────────────

export const addLoyaltyPointsSchema = z.object({
  userId: z.string().cuid(),
  points: z.number().int().positive(),
  action: z.enum(['BOOKING', 'REFERRAL', 'REVIEW', 'MANUAL_ADMIN']),
  reason: z.string().optional(),
});

// ─── Notification Schema ─────────────────────────────────────

export const createNotificationSchema = z.object({
  userId: z.string().cuid(),
  type: z.string(),
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(1000),
  actionUrl: z.string().url().optional(),
  bookingId: z.string().cuid().optional(),
  tourId: z.string().cuid().optional(),
});
