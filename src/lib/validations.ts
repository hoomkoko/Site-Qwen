import { z } from "zod";
import { NextResponse } from "next/server";

// ─── Ortak Şemalar ───────────────────────────────────────────

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  cursor: z.string().optional(),
});

export const idParamSchema = z.object({
  id: z.string().min(1, "ID gerekli"),
});

export const slugParamSchema = z.object({
  slug: z.string().min(1, "Slug gerekli"),
});

// ─── Auth Şemaları ───────────────────────────────────────────

const passwordSchema = z
  .string()
  .min(8, "Şifre en az 8 karakter")
  .regex(/[A-Z]/, "En az bir büyük harf")
  .regex(/[a-z]/, "En az bir küçük harf")
  .regex(/[0-9]/, "En az bir rakam");

export const loginSchema = z.object({
  email: z.string().email("Geçerli bir e-posta giriniz"),
  password: z.string().min(1, "Şifre gerekli"),
  captchaToken: z.string().optional(),
});

export const registerSchema = z.object({
  name: z.string().min(2, "İsim en az 2 karakter").max(100),
  email: z.string().email("Geçerli bir e-posta giriniz"),
  password: passwordSchema,
  phone: z.string().optional(),
  captchaToken: z.string().optional(),
  referralCode: z.string().max(20).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Mevcut şifre gerekli"),
  newPassword: passwordSchema,
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Geçerli bir e-posta giriniz"),
  captchaToken: z.string().optional(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token gerekli"),
  newPassword: passwordSchema,
});

// ─── Tour Şemaları ───────────────────────────────────────────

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
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  sort: z.enum(["price_asc", "price_desc", "rating", "newest", "most_booked"]).default("newest"),
  fields: z.enum(["light", "full"]).default("full"),
});

const tourStatusEnum = z.enum(["active", "inactive", "draft"]);

export const createTourSchema = z.object({
  title: z.string().min(3, "Başlık en az 3 karakter").max(300),
  price: z.number().positive("Fiyat pozitif olmalı"),
  slug: z.string().max(300).optional(),
  status: tourStatusEnum.default("active"),
  subtitle: z.string().max(500).optional().nullable(),
  description: z.string().max(10000).optional().nullable(),
  videoUrl: z.string().url().or(z.literal("")).optional().nullable(),
  verticalVideo: z.string().url().or(z.literal("")).optional().nullable(),
  durationText: z.string().max(200).optional().nullable(),
  durationHours: z.number().nonnegative().optional().nullable(),
  currency: z.string().max(10).default("TRY"),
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
  itinerary: z.any().optional(),
  bookingQuestions: z.any().optional(),
  guideInfo: z.any().optional(),
  meetingInfo: z.any().optional(),
  tourContent: z.any().optional(),
  durationParams: z.any().optional(),
  pricingType: z.string().default("PER_PERSON"),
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
});

export const updateTourSchema = createTourSchema.partial();

// ─── Booking Şemaları ────────────────────────────────────────

export const createBookingSchema = z.object({
  tourId: z.string().min(1, "Tour ID gerekli"),
  adultCount: z.coerce.number().int().min(1, "En az 1 yetişkin").default(1),
  childCount: z.coerce.number().int().nonnegative().default(0),
});

export const updateBookingSchema = z.object({
  status: z.enum(["PENDING", "PAID", "FAILED", "CANCELLED"]).optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "REFUNDED", "FAILED"]).optional(),
  rescheduleDate: z.string().optional(),
  iyzicoToken: z.string().optional(),
  iyzicoPaymentId: z.string().optional(),
});

// ─── Review Şemaları ─────────────────────────────────────────

const RATING_CATEGORIES = ["QUALITY", "VALUE", "GUIDE", "MEETING_POINT", "ITINERARY", "DIFFICULTY"] as const;

export const createReviewSchema = z.object({
  tourId: z.string().cuid("Geçerli bir tur ID gerekli"),
  bookingId: z.string().cuid("Geçerli bir rezervasyon ID gerekli"),
  title: z.string().min(3, "Başlık en az 3 karakter").max(100, "Başlık en fazla 100 karakter"),
  content: z.string().min(10, "Yorum en az 10 karakter").max(1000, "Yorum en fazla 1000 karakter"),
  ratings: z.record(
    z.enum(RATING_CATEGORIES),
    z.number().int().min(1, "Puan 1-5 arasında olmalı").max(5, "Puan 1-5 arasında olmalı")
  ).refine(
    (r) => RATING_CATEGORIES.every((cat) => cat in r),
    "6 kategori için de puan girilmeli (QUALITY, VALUE, GUIDE, MEETING_POINT, ITINERARY, DIFFICULTY)"
  ),
  language: z.string().max(5).optional().nullable(),
});

export const updateReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  title: z.string().max(120).optional().nullable(),
  comment: z.string().max(5000).optional().nullable(),
  photos: z.array(z.string().max(700000)).max(3).optional(),
  isApproved: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  adminReply: z.string().max(5000).optional().nullable(),
});

// ─── Post/Blog Şemaları ──────────────────────────────────────

export const createPostSchema = z.object({
  title: z.string().min(3, "Başlık en az 3 karakter").max(300),
  slug: z.string().max(300).optional(),
  content: z.any().optional(),
  status: z.enum(["draft", "published"]).default("draft"),
  image: z.string().optional().nullable(),
  date: z.string().optional(),
  categories: z.array(z.string()).optional(),
  isCornerstone: z.boolean().default(false),
  metaDescription: z.string().max(500).optional().nullable(),
  focusKeyphrase: z.string().optional().nullable(),
  seoScore: z.string().optional().nullable(),
  readability: z.string().optional().nullable(),
});

export const updatePostSchema = createPostSchema.partial().extend({
  outgoingLinks: z.number().int().optional(),
  incomingLinks: z.number().int().optional(),
});

// ─── Contact Şeması ──────────────────────────────────────────

export const contactSchema = z.object({
  name: z.string().min(2, "İsim en az 2 karakter").max(200),
  email: z.string().email("Geçerli bir e-posta giriniz").max(254),
  subject: z.string().min(3, "Konu en az 3 karakter").max(300),
  message: z.string().min(10, "Mesaj en az 10 karakter").max(10000),
  phone: z.string().max(30).optional().nullable(),
  captchaToken: z.string().optional(),
});

// ─── Newsletter Şeması ──────────────────────────────────────

export const newsletterSchema = z.object({
  email: z.string().email("Geçerli bir e-posta giriniz"),
});

// ─── PromoCode Validate Şeması ──────────────────────────────

export const promoValidateSchema = z.object({
  code: z.string().min(1, "Promo kodu gerekli"),
  subtotal: z.number().nonnegative().default(0),
});

// ─── Profile Şeması ─────────────────────────────────────────

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  email: z.string().email().max(254).optional(),
  phone: z.string().max(30).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  image: z.string().max(500).optional().nullable(),
});

// ─── Cart Şeması ────────────────────────────────────────────
// Note: addToCart validation uses addToCartCheckoutSchema from checkout-schemas.ts

export const updateCartSchema = z.object({
  id: z.string().min(1, "Item ID gerekli"),
  adultCount: z.coerce.number().int().nonnegative().optional(),
  childCount: z.coerce.number().int().nonnegative().optional(),
});

// ─── Wishlist Şeması ────────────────────────────────────────

export const wishlistSchema = z.object({
  tourId: z.string().min(1, "Tour ID gerekli"),
});

// ─── Category Şeması ────────────────────────────────────────

export const createCategorySchema = z.object({
  name: z.string().min(2, "İsim en az 2 karakter").max(100),
  slug: z.string().max(100).optional(),
  description: z.string().max(500).optional().nullable(),
});

export const updateCategorySchema = createCategorySchema.partial();

// ─── Location Şeması ────────────────────────────────────────

export const createLocationSchema = z.object({
  name: z.string().min(2, "İsim en az 2 karakter").max(100),
  slug: z.string().max(100).optional(),
  image: z.string().optional().nullable(),
  country: z.string().max(100).optional().nullable(),
});

export const updateLocationSchema = createLocationSchema.partial();

// ─── Destination Şeması ─────────────────────────────────────

export const createDestinationSchema = z.object({
  name: z.string().min(2, "İsim en az 2 karakter").max(100),
  image: z.string().optional().nullable(),
  tourCount: z.string().optional().nullable(),
  langKey: z.string().optional().nullable(),
  orderIndex: z.number().int().nonnegative().default(0),
});

export const updateDestinationSchema = createDestinationSchema.partial();

// ─── Availability Şeması ────────────────────────────────────

export const availabilityQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format: YYYY-MM-DD"),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format: YYYY-MM-DD"),
});

// ─── CancellationPolicy Şeması ──────────────────────────────

export const cancellationPolicySchema = z.object({
  freeCancelHours: z.number().int().min(0).max(720).default(48),
  partialHours: z.number().int().min(0).max(720).default(24),
  partialRefund: z.number().min(0).max(100).default(50),
  noRefundHours: z.number().int().min(0).max(720).default(12),
});

// ─── Guest Checkout Şeması ──────────────────────────────────

export const guestCheckoutSchema = z.object({
  guestEmail: z.string().email("Geçerli bir e-posta giriniz"),
  guestName: z.string().min(2, "İsim en az 2 karakter").max(100),
  guestPhone: z.string().regex(/^\+?[\d\s\-()\\.]{7,20}$/, "Geçerli bir telefon numarası giriniz"),
  cartItems: z.array(z.object({
    tourId: z.string().min(1),
    adultCount: z.coerce.number().int().positive().optional(),
    childCount: z.coerce.number().int().nonnegative().optional(),
  })).min(1, "Sepet boş olamaz"),
  firstName: z.string().min(1, "İsim gerekli").max(100),
  lastName: z.string().min(1, "Soyisim gerekli").max(100),
  email: z.string().email("Geçerli bir e-posta giriniz"),
  phone: z.string().min(5, "Telefon en az 5 karakter").max(30),
  promoCode: z.string().max(50).optional(),
});

// ─── Payment Şeması ─────────────────────────────────────────

export const initializePaymentSchema = z.object({
  cartItems: z.array(z.object({
    tourId: z.string().min(1),
    adultCount: z.coerce.number().int().positive().optional(),
    childCount: z.coerce.number().int().nonnegative().optional(),
  })).min(1, "Sepet boş olamaz"),
  firstName: z.string().min(1, "İsim gerekli").max(100),
  lastName: z.string().min(1, "Soyisim gerekli").max(100),
  email: z.string().email("Geçerli bir e-posta giriniz"),
  phone: z.string().min(5, "Telefon en az 5 karakter").max(30),
  promoCode: z.string().max(50).optional(),
});

// ─── Admin User Update ──────────────────────────────────────

export const adminUpdateUserSchema = z.object({
  role: z.enum(["CUSTOMER", "ADMIN", "GUIDE"]).optional(),
});

// ─── Gallery Şeması ─────────────────────────────────────────

export const createGallerySchema = z.object({
  url: z.string().min(1, "URL gerekli"),
  alt: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  orderIndex: z.number().int().nonnegative().default(0),
  author: z.string().optional().nullable(),
});

export const updateGallerySchema = createGallerySchema.partial();

// ─── Validasyon Helper ───────────────────────────────────────

/**
 * Request body'yi Zod şemasıyla validate eder.
 * Başarısız olursa 400 response döner, başarılı olursa parsed data döner.
 */
export function validateBody<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; response: NextResponse } {
  const result = schema.safeParse(data);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return {
      success: false,
      response: NextResponse.json(
        {
          error: "Validation error",
          details: errors,
        },
        { status: 400 }
      ),
    };
  }
  return { success: true, data: result.data };
}

/**
 * Query parametrelerini Zod şemasıyla validate eder.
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

// ─── Review Photo Şeması ─────────────────────────────────────

export const MAX_REVIEW_PHOTOS = 5;
export const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/webp", "image/avif"];

export const uploadReviewPhotoSchema = z.object({
  reviewId: z.string().cuid("Invalid review ID"),
  files: z.array(z.instanceof(File))
    .max(MAX_REVIEW_PHOTOS, `Max ${MAX_REVIEW_PHOTOS} photos allowed`)
    .refine(
      (files) => files.every((f) => f.size <= MAX_PHOTO_SIZE),
      "Each file must be max 5MB"
    )
    .refine(
      (files) => files.every((f) => ALLOWED_PHOTO_TYPES.includes(f.type)),
      "Only JPEG, WebP, AVIF formats allowed"
    ),
});

// ─── Loyalty Şeması ─────────────────────────────────────────

export const addLoyaltyPointsSchema = z.object({
  userId: z.string().cuid(),
  points: z.number().int().positive(),
  action: z.enum(["BOOKING", "REFERRAL", "REVIEW", "MANUAL_ADMIN"]),
  reason: z.string().optional(),
});

// ─── Notification Şeması ─────────────────────────────────────

export const createNotificationSchema = z.object({
  userId: z.string().cuid(),
  type: z.string(),
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(1000),
  actionUrl: z.string().url().optional(),
  bookingId: z.string().cuid().optional(),
  tourId: z.string().cuid().optional(),
});
