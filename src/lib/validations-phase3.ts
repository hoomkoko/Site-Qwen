import { z } from "zod";

// ─── REVIEW VALIDATIONS ─────────────────────────────────────

export const createReviewSchema = z.object({
  tourId: z.string().cuid("Invalid tour ID"),
  bookingId: z.string().cuid("Invalid booking ID"),
  title: z.string().min(3, "Title too short (min 3)").max(100, "Title too long (max 100)"),
  content: z.string().min(10, "Content too short (min 10)").max(1000, "Content too long (max 1000)"),
  ratings: z.record(
    z.enum(["QUALITY", "VALUE", "GUIDE", "MEETING_POINT", "ITINERARY", "DIFFICULTY"]),
    z.number().int().min(1, "Rating must be 1-5").max(5, "Rating must be 1-5")
  ).refine(
    (ratings) => Object.keys(ratings).length === 6,
    "All 6 rating dimensions required"
  ),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

// ─── REVIEW PHOTO VALIDATIONS ──────────────────────────────

export const MAX_REVIEW_PHOTOS = 5;
export const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/webp", "image/avif"];

export const uploadReviewPhotoSchema = z.object({
  reviewId: z.string().cuid("Invalid review ID"),
  files: z.array(z.instanceof(File))
    .max(MAX_REVIEW_PHOTOS, `Max ${MAX_REVIEW_PHOTOS} photos allowed`)
    .refine(
      (files) => files.every(f => f.size <= MAX_PHOTO_SIZE),
      `Each file must be max 5MB`
    )
    .refine(
      (files) => files.every(f => ALLOWED_PHOTO_TYPES.includes(f.type)),
      "Only JPEG, WebP, AVIF formats allowed"
    ),
});

// ─── LOYALTY VALIDATIONS ────────────────────────────────────

export const addLoyaltyPointsSchema = z.object({
  userId: z.string().cuid(),
  points: z.number().int().positive(),
  action: z.enum(["BOOKING", "REFERRAL", "REVIEW", "MANUAL_ADMIN"]),
  reason: z.string().optional(),
});

// ─── NOTIFICATION VALIDATIONS ──────────────────────────────

export const createNotificationSchema = z.object({
  userId: z.string().cuid(),
  type: z.string(),
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(1000),
  actionUrl: z.string().url().optional(),
  bookingId: z.string().cuid().optional(),
  tourId: z.string().cuid().optional(),
});

// ─── EXTERNAL REVIEW SYNC VALIDATIONS ──────────────────────────

export const externalReviewSchema = z.object({
  tourId: z.string().cuid(),
  source: z.enum(["GOOGLE", "TRIPADVISOR", "BOOKING_COM"]),
  externalId: z.string(),
  authorName: z.string(),
  rating: z.number().int().min(1).max(5),
  text: z.string(),
  reviewDate: z.date().or(z.string().datetime()),
});

// ─── CSRF TOKEN VALIDATIONS ────────────────────────────────

export const csrfTokenSchema = z.object({
  token: z.string().min(32, "Invalid CSRF token"),
  sessionToken: z.string().min(32, "Invalid session token"),
});
