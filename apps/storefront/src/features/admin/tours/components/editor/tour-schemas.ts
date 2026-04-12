import { z } from 'zod';

/* ------------------------------------------------------------------ */
/*  Tour editor Zod schemas — one per form section                     */
/* ------------------------------------------------------------------ */

export const tourBasicsSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  slug: z
    .string()
    .min(2, 'Slug must be at least 2 characters')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug may only contain lowercase letters, numbers, and hyphens'
    ),
  status: z.enum(['active', 'draft', 'inactive', 'archived']),
  category: z.string().min(1, 'Category is required'),
  duration: z.string().min(1, 'Duration is required'),
  pricingType: z.enum(['PER_PERSON', 'PER_HOUR', 'PER_GROUP']),
  shortDesc: z.string().max(300, 'Short description must be under 300 characters'),
  customTag: z.string().optional().nullable(),
  isFeatured: z.boolean().default(false),
});

export const tourPricingSchema = z.object({
  basePrice: z.number().min(0, 'Price cannot be negative'),
  basePriceDiscount: z.number().min(0).optional(),
  adultPrice: z.number().min(0).optional(),
  adultDiscount: z.number().min(0).optional(),
  childPrice: z.number().min(0).optional(),
  childDiscount: z.number().min(0).optional(),
  infantPrice: z.number().min(0).optional(),
  infantDiscount: z.number().min(0).optional(),
  otaPrice: z.number().min(0).optional(),
});

export const tourMediaSchema = z.object({
  mainImage: z.string().min(1, 'Main image is required'),
  gallery: z.array(z.string()).optional().default([]),
  videoUrl: z.string().url('Must be a valid URL').optional().nullable().or(z.literal('')),
  verticalVideo: z.string().url('Must be a valid URL').optional().nullable().or(z.literal('')),
});

export const tourDescriptionSchema = z.object({
  fullDesc: z.string().min(10, 'Full description must be at least 10 characters'),
});

export const tourLocationsSchema = z.object({
  locations: z.array(z.string()).min(1, 'At least one location is required'),
});

export const tourHighlightsSchema = z.object({
  highlights: z.array(z.string()).min(1, 'At least one highlight is required'),
  inclusions: z.array(z.string()).optional().default([]),
  exclusions: z.array(z.string()).optional().default([]),
});

export const tourItinerarySchema = z.object({
  itinerary: z
    .array(
      z.object({
        title: z.string().min(1, 'Stop title is required'),
        type: z.string().optional().default('stop'),
        description: z.string().optional().default(''),
        duration: z.string().optional().default(''),
        lat: z.number().optional().default(0),
        lng: z.number().optional().default(0),
      })
    )
    .min(1, 'At least one itinerary stop is required'),
});

export const tourLogisticsSchema = z.object({
  logistics: z.object({
    transport: z.string().optional().default(''),
    guide: z.string().optional().default(''),
    guideLangs: z.string().optional().default(''),
  }),
});

export const tourGuideInfoSchema = z.object({
  guideInfo: z
    .object({
      hasGuides: z.boolean().default(false),
      inPersonType: z.enum(['OFFICIAL', 'INDEPENDENT', 'NONE']).optional(),
      supportedLangs: z
        .array(
          z.object({
            language: z.string().min(1),
            inPerson: z.boolean().default(false),
            audio: z.boolean().default(false),
            written: z.boolean().default(false),
          })
        )
        .optional()
        .default([]),
    })
    .optional(),
});

export const tourMeetingSchema = z.object({
  meetingInfo: z
    .object({
      meetingType: z.enum(['MEET_AT_POINT', 'PICKUP_ONLY', 'MEET_OR_PICKUP']).optional(),
      pickupGeneralAreas: z.boolean().optional().default(false),
      pickupSpecificLocs: z.array(z.string()).optional().default([]),
      allowCustomPickup: z.boolean().optional().default(false),
      pickupStartValue: z.number().optional().default(0),
      pickupStartUnit: z.enum(['minutes', 'hours']).optional().default('minutes'),
      pickupDetails: z.string().optional().default(''),
      meetingPoints: z
        .array(
          z.object({
            address: z.string().min(1, 'Address is required'),
            instructions: z.string().optional().default(''),
            lat: z.number().optional().default(0),
            lng: z.number().optional().default(0),
            mapUrl: z.string().optional().default(''),
          })
        )
        .optional()
        .default([]),
      endAtMeetingPoint: z.boolean().optional().default(true),
    })
    .optional(),
});

export const tourBookingSchema = z.object({
  addons: z
    .array(
      z.object({
        label: z.string().min(1, 'Addon label is required'),
        price: z.number().min(0),
        perPerson: z.boolean().default(false),
      })
    )
    .optional()
    .default([]),
  bookingQuestions: z
    .array(
      z.object({
        question: z.string().min(1, 'Question text is required'),
        required: z.boolean().default(false),
      })
    )
    .optional()
    .default([]),
  importantInfo: z.array(z.string()).optional().default([]),
  tourContent: z
    .object({
      aboutActivity: z
        .object({
          cancellation: z.string().optional().default(''),
          ticketType: z.string().optional().default(''),
          confirmation: z.string().optional().default(''),
          pickup: z.string().optional().default(''),
          accessibility: z.string().optional().default(''),
        })
        .optional(),
      important: z
        .object({
          whatToBring: z.array(z.string()).optional().default([]),
          notAllowed: z.array(z.string()).optional().default([]),
          notSuitableFor: z.array(z.string()).optional().default([]),
          knowBeforeYouGo: z.array(z.string()).optional().default([]),
        })
        .optional(),
    })
    .optional(),
});

export const tourRulesSchema = z.object({
  rules: z.object({
    notSuitable: z.array(z.string()).optional().default([]),
    petPolicy: z.string().optional().default(''),
    refundPolicy: z.string().optional().default(''),
    knowBefore: z.string().optional().default(''),
  }),
});

export const tourOperationsSchema = z.object({
  business: z.object({
    commAmir: z.string().optional().default(''),
    commAziz: z.string().optional().default(''),
    viatorId: z.string().optional().default(''),
    gygId: z.string().optional().default(''),
    seasonMode: z.string().optional().default('year-round'),
  }),
  isGroupCombo: z.boolean().optional().default(false),
  comboTourIds: z.array(z.number()).optional().default([]),
  refCode: z.string().optional().default(''),
});

export const tourSeoSchema = z.object({
  seoTitle: z.string().max(70, 'SEO title should be under 70 characters').optional().nullable(),
  seoDescription: z
    .string()
    .max(160, 'SEO description should be under 160 characters')
    .optional()
    .nullable(),
  seoKeywords: z.array(z.string()).optional().nullable(),
  canonicalUrl: z.string().url('Must be a valid URL').optional().nullable(),
});

/* ------------------------------------------------------------------ */
/*  Combined tour validation schema                                    */
/* ------------------------------------------------------------------ */

export const tourValidationSchema = z.object({
  ...tourBasicsSchema.shape,
  ...tourPricingSchema.shape,
  ...tourMediaSchema.shape,
  ...tourDescriptionSchema.shape,
  ...tourLocationsSchema.shape,
  ...tourHighlightsSchema.shape,
  ...tourItinerarySchema.shape,
  ...tourLogisticsSchema.shape,
  ...tourGuideInfoSchema.shape,
  ...tourMeetingSchema.shape,
  ...tourBookingSchema.shape,
  ...tourRulesSchema.shape,
  ...tourOperationsSchema.shape,
  ...tourSeoSchema.shape,
});

export type TourBasicsForm = z.infer<typeof tourBasicsSchema>;
export type TourPricingForm = z.infer<typeof tourPricingSchema>;
export type TourMediaForm = z.infer<typeof tourMediaSchema>;
export type TourDescriptionForm = z.infer<typeof tourDescriptionSchema>;
export type TourLocationsForm = z.infer<typeof tourLocationsSchema>;
export type TourHighlightsForm = z.infer<typeof tourHighlightsSchema>;
export type TourItineraryForm = z.infer<typeof tourItinerarySchema>;
export type TourLogisticsForm = z.infer<typeof tourLogisticsSchema>;
export type TourGuideInfoForm = z.infer<typeof tourGuideInfoSchema>;
export type TourMeetingForm = z.infer<typeof tourMeetingSchema>;
export type TourBookingForm = z.infer<typeof tourBookingSchema>;
export type TourRulesForm = z.infer<typeof tourRulesSchema>;
export type TourOperationsForm = z.infer<typeof tourOperationsSchema>;
export type TourSeoForm = z.infer<typeof tourSeoSchema>;
