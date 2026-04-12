import { z } from 'zod';

export const superAdminRoleValues = [
  'SUPER_ADMIN',
  'MERCHANDISER',
  'CATALOG_MANAGER',
  'FINANCE_VIEWER',
  'QA_MANAGER',
] as const;

export const superAdminRoleSchema = z.enum(superAdminRoleValues);
export const staffLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(120),
});
export const superAdminLoginSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(60),
  role: superAdminRoleSchema,
  accessCode: z.string().trim().min(3).max(120),
});

export const releaseStateSchema = z.enum(['draft', 'validated', 'published']);
export const catalogLifecycleStateSchema = z.enum([
  'draft',
  'in_review',
  'approved',
  'scheduled',
  'published',
  'archived',
  'qa_blocked',
]);

export const publishRequestSchema = z.object({
  entityId: z.string().min(1),
  entityType: z.string().min(1),
  releaseState: releaseStateSchema,
});

const multilineItemsSchema = z.array(z.string().trim().min(1)).max(24).default([]);
const selectionItemsSchema = z.array(z.string().trim().min(1)).max(60).default([]);

export const superAdminTourStatusSchema = z.enum(['active', 'inactive', 'draft']);
export const superAdminHomepageImageModeSchema = z.enum(['category', 'custom', 'video']);
export const superAdminHomepagePreviewStateSchema = z.enum(['draft', 'live']);
export const superAdminSavedViewSchema = z.enum([
  'all',
  'ready',
  'missing-hero',
  'no-default-option',
  'unpublished',
]);

export const superAdminTourCatalogFiltersSchema = z.object({
  query: z.string().trim().max(200).optional().default(''),
  status: z.enum(['all', 'draft', 'validated', 'published', 'qa-blocked']).default('all'),
  view: superAdminSavedViewSchema.default('all'),
  featuredOnly: z.boolean().optional().default(false),
  incompleteOnly: z.boolean().optional().default(false),
  showColumns: z
    .array(
      z.enum([
        'status',
        'quality',
        'missing',
        'publish',
        'channel',
        'updated',
        'owner',
        'location',
        'category',
      ])
    )
    .default(['status', 'quality', 'missing', 'publish', 'channel', 'updated']),
});

export const superAdminTourQuickActionSchema = z.object({
  tourId: z.string().min(1),
  action: z.enum(['archive', 'unarchive', 'mark-draft', 'mark-active', 'duplicate']),
});

export const superAdminTourReleaseActionSchema = z.object({
  tourId: z.string().min(1),
  action: z.enum(['submit', 'approve', 'schedule', 'publish']),
  changeNote: z.string().trim().max(500).optional().nullable(),
  scheduledFor: z.string().trim().optional().nullable(),
});

export const superAdminTourStudioUpdateSchema = z.object({
  tourId: z.string().min(1),
  title: z.string().trim().min(3).max(300),
  slug: z.string().trim().max(300).optional().nullable(),
  subtitle: z.string().trim().max(500).optional().nullable(),
  status: superAdminTourStatusSchema,
  price: z.coerce.number().min(0),
  adultPrice: z.coerce.number().min(0).optional().nullable(),
  childPrice: z.coerce.number().min(0).optional().nullable(),
  infantPrice: z.coerce.number().min(0).optional().nullable(),
  adultDiscount: z.coerce.number().min(0).max(100).optional().nullable(),
  childDiscount: z.coerce.number().min(0).max(100).optional().nullable(),
  infantDiscount: z.coerce.number().min(0).max(100).optional().nullable(),
  basePriceDiscount: z.coerce.number().min(0).max(100).optional().nullable(),
  otaPrice: z.coerce.number().min(0).optional().nullable(),
  durationText: z.string().trim().max(200).optional().nullable(),
  durationHours: z.coerce.number().min(0).optional().nullable(),
  pricingType: z.string().trim().min(1).max(100),
  currency: z.string().trim().min(1).max(10).default('TRY'),
  capacity: z.coerce.number().int().min(1).max(500).default(20),
  mainImage: z.string().trim().max(4000).optional().nullable(),
  videoUrl: z.string().trim().url().or(z.literal('')).optional().nullable(),
  verticalVideo: z.string().trim().url().or(z.literal('')).optional().nullable(),
  sideImages: z.array(z.string().trim().min(1)).max(20).default([]),
  gallery: z.array(z.string().trim().min(1)).max(30).default([]),
  badge: z.string().trim().max(100).optional().nullable(),
  customTag: z.string().trim().max(100).optional().nullable(),
  isFeatured: z.boolean().default(false),
  isGroupPackage: z.boolean().default(false),
  packageTourIds: z.array(z.string().trim().min(1)).max(30).default([]),
  comboDiscount: z.coerce.number().min(0).max(100).optional().nullable(),
  categoryId: z.string().trim().min(1).optional().nullable(),
  locationId: z.string().trim().min(1).optional().nullable(),
  startDate: z.string().trim().optional().nullable(),
  endDate: z.string().trim().optional().nullable(),
  description: z.string().trim().max(10000).optional().nullable(),
  highlights: multilineItemsSchema,
  includes: multilineItemsSchema,
  excludes: multilineItemsSchema,
  importantInfo: multilineItemsSchema,
  itinerary: z.unknown().optional().nullable(),
  bookingQuestions: z.unknown().optional().nullable(),
  addons: z.unknown().optional().nullable(),
  guideInfo: z.unknown().optional().nullable(),
  meetingInfo: z.unknown().optional().nullable(),
  tourContent: z.unknown().optional().nullable(),
  durationParams: z.unknown().optional().nullable(),
});

export const superAdminTourStudioCreateSchema = superAdminTourStudioUpdateSchema.omit({
  tourId: true,
});

const superAdminOptionMeetingOverrideSchema = z
  .object({
    label: z.string().trim().max(160).optional().nullable(),
    address: z.string().trim().max(500).optional().nullable(),
    instructions: z.string().trim().max(1000).optional().nullable(),
    lat: z.number().min(-90).max(90).optional().nullable(),
    lng: z.number().min(-180).max(180).optional().nullable(),
    mapUrl: z.string().trim().url().optional().nullable(),
  })
  .nullable()
  .optional();

const superAdminOptionPricingTierSchema = z.object({
  label: z.string().trim().min(1).max(160),
  amount: z.number().min(0),
  kind: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional().nullable(),
});

export const superAdminOptionStudioUpdateSchema = z.object({
  tourId: z.string().min(1),
  optionId: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  status: z.string().trim().min(1).max(50),
  price: z.coerce.number().min(0),
  childPrice: z.coerce.number().min(0).optional().nullable(),
  originalPrice: z.coerce.number().min(0).optional().nullable(),
  discountPct: z.coerce.number().int().min(0).max(100).optional().nullable(),
  pricingType: z.string().trim().min(1).max(100).default('PER_PERSON'),
  isDefault: z.boolean().default(false),
  isPopular: z.boolean().default(false),
  reserveNowPay: z.boolean().default(true),
  greetingLang: z.string().trim().max(100).optional().nullable(),
  meetingPoint: z.string().trim().max(500).optional().nullable(),
  cancellationHrs: z.coerce.number().int().min(0).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).optional().nullable(),
  availabilityNote: z.string().trim().max(500).optional().nullable(),
  languages: multilineItemsSchema,
  timeSlots: multilineItemsSchema,
  summaryBullets: z.array(z.string().trim().min(1)).max(10).default([]),
  meetingOverride: superAdminOptionMeetingOverrideSchema,
  pricingTiers: z.array(superAdminOptionPricingTierSchema).max(12).default([]),
});

export const superAdminOptionStudioCreateSchema = superAdminOptionStudioUpdateSchema.omit({
  optionId: true,
});

export const superAdminHomepageDraftUpdateSchema = z.object({
  heroTitle: z.string().trim().min(3).max(200),
  heroSubtitle: z.string().trim().max(400),
  imageMode: superAdminHomepageImageModeSchema,
  galleryCategory: z.string().trim().max(120),
  imageUrls: z.array(z.string().trim().url()).max(12).default([]),
  videoUrl: z.string().trim().max(4000).optional().nullable(),
  metaTitle: z.string().trim().max(70),
  metaDescription: z.string().trim().max(170),
  previewState: superAdminHomepagePreviewStateSchema,
  featuredTourIds: selectionItemsSchema,
  featuredReviewIds: selectionItemsSchema,
  destinationOrderIds: selectionItemsSchema,
  visibleDestinationIds: selectionItemsSchema,
});

export const superAdminHomepageRollbackSchema = z.object({
  versionId: z.string().trim().min(1),
});

export function normalizeMultilineInput(value: FormDataEntryValue | string | null | undefined) {
  if (typeof value !== 'string') {
    return [];
  }

  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export type SuperAdminRole = z.infer<typeof superAdminRoleSchema>;
export type SuperAdminLoginInput = z.infer<typeof superAdminLoginSchema>;
export type StaffLoginInput = z.infer<typeof staffLoginSchema>;
export type PublishRequest = z.infer<typeof publishRequestSchema>;
export type CatalogLifecycleState = z.infer<typeof catalogLifecycleStateSchema>;
export type SuperAdminTourCatalogFilters = z.infer<typeof superAdminTourCatalogFiltersSchema>;
export type SuperAdminTourQuickAction = z.infer<typeof superAdminTourQuickActionSchema>;
export type SuperAdminTourReleaseAction = z.infer<typeof superAdminTourReleaseActionSchema>;
export type SuperAdminTourStudioUpdateInput = z.infer<typeof superAdminTourStudioUpdateSchema>;
export type SuperAdminTourStudioCreateInput = z.infer<typeof superAdminTourStudioCreateSchema>;
export type SuperAdminOptionStudioUpdateInput = z.infer<typeof superAdminOptionStudioUpdateSchema>;
export type SuperAdminOptionStudioCreateInput = z.infer<typeof superAdminOptionStudioCreateSchema>;
export type SuperAdminHomepageDraftUpdateInput = z.infer<
  typeof superAdminHomepageDraftUpdateSchema
>;
export type SuperAdminHomepageRollbackInput = z.infer<typeof superAdminHomepageRollbackSchema>;
