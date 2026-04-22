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
const optionalUrlSchema = mediaUrlSchema.optional().nullable();
const optionalTextSchema = (max: number) => z.string().trim().max(max).optional().nullable();
const optionalDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .optional()
  .nullable();
const weekdayCodeSchema = z.enum(['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']);
export const superAdminTravelerCategoryValues = [
  'adult',
  'child',
  'infant',
  'senior',
  'youth',
] as const;
export const superAdminTravelerCategorySchema = z.enum(superAdminTravelerCategoryValues);
export const superAdminOptionPricingBasisValues = [
  'PER_PERSON',
  'PER_GROUP',
  'PER_VEHICLE',
  'PER_BOAT',
  'PER_TABLE',
  'PER_PACKAGE',
  'PER_HOUR',
] as const;
export const superAdminOptionPricingBasisSchema = z.enum(superAdminOptionPricingBasisValues);
const ageRangeBandSchema = superAdminTravelerCategorySchema;
const pricingTierSchema = z
  .object({
    label: z.string().trim().min(1).max(160),
    amount: z.coerce.number().min(0),
    kind: z.string().trim().min(1).max(100),
    appliesTo: z.string().trim().max(200).optional().nullable(),
    appliesToCategories: z.array(superAdminTravelerCategorySchema).max(5).optional().default([]),
    minPartySize: z.coerce.number().int().min(1).max(999).optional().nullable(),
    maxPartySize: z.coerce.number().int().min(1).max(999).optional().nullable(),
    description: z.string().trim().max(500).optional().nullable(),
    value: z.union([z.string(), z.number(), z.boolean(), z.null()]).optional(),
    metadata: z.record(z.string(), z.unknown()).optional().nullable(),
  })
  .superRefine((value, ctx) => {
    const requiresPartySizeBounds = value.kind === 'group_size';
    if (requiresPartySizeBounds && value.minPartySize === null && value.maxPartySize === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPartySize'],
        message: 'Group size tiers need min or max party size.',
      });
    }

    const minPartySize =
      typeof value.minPartySize === 'number' && Number.isFinite(value.minPartySize)
        ? value.minPartySize
        : null;
    const maxPartySize =
      typeof value.maxPartySize === 'number' && Number.isFinite(value.maxPartySize)
        ? value.maxPartySize
        : null;

    if (minPartySize !== null && maxPartySize !== null && maxPartySize < minPartySize) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxPartySize'],
        message: 'Max party size must be greater than or equal to min party size.',
      });
    }
  });
const pricingDateBlockSchema = z
  .object({
    label: z.string().trim().min(1).max(160),
    startDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
    endDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
    adjustmentMode: z
      .enum(['flat_override', 'percent_discount', 'percent_surcharge'])
      .default('flat_override'),
    adjustmentValue: z.coerce.number().min(0).optional().nullable(),
    appliesTo: z.string().trim().max(200).optional().nullable(),
    appliesToCategories: z.array(superAdminTravelerCategorySchema).max(5).optional().default([]),
    note: z.string().trim().max(300).optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.endDate < value.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date must be on or after start date.',
      });
    }
  });
const optionTravelerTypePricingSchema = z.object({
  travelerType: superAdminTravelerCategorySchema,
  ageRangeId: superAdminTravelerCategorySchema.optional().nullable(),
  label: z.string().trim().max(80).optional().nullable(),
  price: z.coerce.number().min(0).optional().nullable(),
  isFree: z.boolean().default(false),
});
const meetingOverrideSchema = z
  .object({
    label: z.string().trim().max(160).optional().nullable(),
    address: z.string().trim().max(500).optional().nullable(),
    instructions: z.string().trim().max(1000).optional().nullable(),
    pickupOverrideEnabled: z.boolean().optional().nullable(),
  })
  .optional()
  .nullable();
const optionPickupZoneSelectionSchema = z.object({
  zoneId: z.string().trim().min(1).max(80),
  fee: z.coerce.number().min(0).optional().nullable(),
});
const optionAddonPricingModeSchema = z.enum(['per_person', 'per_booking', 'quantity_based']);
const optionAddonSchema = z.object({
  id: z.string().trim().max(120).optional().nullable(),
  label: z.string().trim().min(1).max(160),
  amount: z.coerce.number().min(0),
  pricingMode: optionAddonPricingModeSchema.default('per_person'),
  description: z.string().trim().max(500).optional().nullable(),
});
const optionScheduleWindowSchema = z.object({
  label: z.string().trim().min(1).max(120),
  startTime: z.string().trim().max(40).optional().nullable(),
  endTime: z.string().trim().max(40).optional().nullable(),
  daysOfWeek: z.array(weekdayCodeSchema).max(7).default([]),
  note: z.string().trim().max(300).optional().nullable(),
});
const optionBlackoutDateSchema = z.object({
  startDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  endDate: optionalDateSchema,
  reason: z.string().trim().max(300).optional().nullable(),
  scope: z.string().trim().max(80).optional().nullable(),
});
const optionScheduleRulesSchema = z
  .object({
    timezone: z.string().trim().max(80).optional().nullable(),
    recurrence: z
      .object({
        frequency: z
          .enum(['manual', 'daily', 'weekly', 'selected_days', 'seasonal'])
          .default('manual'),
        interval: z.coerce.number().int().min(1).max(30).optional().nullable(),
        daysOfWeek: z.array(weekdayCodeSchema).max(7).default([]),
        startDate: optionalDateSchema,
        endDate: optionalDateSchema,
        bookingCutoffHours: z.coerce.number().int().min(0).max(720).optional().nullable(),
      })
      .optional()
      .nullable(),
    operatingWindows: z.array(optionScheduleWindowSchema).max(24).default([]),
    blackoutDates: z.array(optionBlackoutDateSchema).max(60).default([]),
  })
  .optional()
  .nullable();
const optionCapacitySlotOverrideSchema = z.object({
  slot: z.string().trim().min(1).max(40),
  capacity: z.coerce.number().int().min(0).max(5000),
  note: z.string().trim().max(200).optional().nullable(),
});
const optionCapacityRulesSchema = z
  .object({
    mode: z.enum(['fixed_total', 'per_time_slot']).default('fixed_total'),
    minGuests: z.coerce.number().int().min(0).max(5000).optional().nullable(),
    maxGuests: z.coerce.number().int().min(0).max(5000).optional().nullable(),
    perBookingMax: z.coerce.number().int().min(0).max(5000).optional().nullable(),
    releaseWindowHours: z.coerce.number().int().min(0).max(720).optional().nullable(),
    slotOverrides: z.array(optionCapacitySlotOverrideSchema).max(24).default([]),
  })
  .optional()
  .nullable();
const optionLateArrivalPolicySchema = z.enum([
  'allow_join_if_possible',
  'contact_support',
  'no_show',
]);
const optionPolicyOverridesSchema = z
  .object({
    weatherPolicy: optionalTextSchema(1000),
    childPolicy: optionalTextSchema(1000),
    accessibilityPolicy: optionalTextSchema(1000),
    lateArrivalPolicy: optionLateArrivalPolicySchema.optional().nullable(),
    reschedulePolicy: optionalTextSchema(1000),
    privateBookingPolicy: optionalTextSchema(1000),
  })
  .strict()
  .optional()
  .nullable();
const optionBookingQuestionTypeSchema = z.enum([
  'short_text',
  'long_text',
  'single_select',
  'yes_no',
  'number',
]);
const optionBookingQuestionVisibilityRuleSchema = z.enum([
  'none',
  'logistics_mode_pickup',
  'logistics_mode_meeting_point',
  'logistics_mode_none',
]);
const optionBookingQuestionBaseSchema = z.object({
  id: z.string().trim().max(120).optional().nullable(),
  question: z.string().trim().min(1).max(300),
  hint: z.string().trim().max(300).optional().nullable(),
  questionType: optionBookingQuestionTypeSchema.default('short_text'),
  selectOptions: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
  scope: z.literal('booking').default('booking'),
});
const optionRequiredQuestionSchema = optionBookingQuestionBaseSchema
  .extend({
    required: z.boolean().default(true),
  })
  .superRefine((value, ctx) => {
    if (value.questionType === 'single_select' && value.selectOptions.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['selectOptions'],
        message: 'Select questions must include at least one selectable option.',
      });
    }
  });
const optionConditionalQuestionSchema = optionBookingQuestionBaseSchema
  .extend({
    required: z.boolean().default(false),
    visibilityRule: optionBookingQuestionVisibilityRuleSchema.default('none'),
    condition: z.string().trim().max(300).optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.questionType === 'single_select' && value.selectOptions.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['selectOptions'],
        message: 'Select questions must include at least one selectable option.',
      });
    }
    if (
      value.visibilityRule === 'none' &&
      !(value.condition && value.condition.trim().length > 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['condition'],
        message: 'Conditional questions need a visibility rule or condition expression.',
      });
    }
  });

function refineOptionBookingQuestions(
  value: {
    requiredQuestions: Array<{ question: string }>;
    conditionalQuestions: Array<{ question: string }>;
    meetingOverride?: { pickupOverrideEnabled?: boolean | null } | null;
    pickupZoneSelections?: Array<{ zoneId: string }>;
    meetingPoint?: string | null;
  },
  ctx: z.RefinementCtx
) {
  const normalizeQuestion = (question: string) => question.trim().toLowerCase();
  const seenQuestions = new Set<string>();

  for (const [index, row] of value.requiredQuestions.entries()) {
    const key = normalizeQuestion(row.question);
    if (seenQuestions.has(key)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['requiredQuestions', index, 'question'],
        message: 'Duplicate booking question labels are not allowed.',
      });
    }
    seenQuestions.add(key);
  }

  for (const [index, row] of value.conditionalQuestions.entries()) {
    const key = normalizeQuestion(row.question);
    if (seenQuestions.has(key)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['conditionalQuestions', index, 'question'],
        message: 'Duplicate booking question labels are not allowed.',
      });
    }
    seenQuestions.add(key);
  }

  const pickupEnabled =
    value.meetingOverride?.pickupOverrideEnabled === true ||
    (value.pickupZoneSelections?.length ?? 0) > 0 ||
    Boolean(value.meetingPoint && value.meetingPoint.toLowerCase().includes('pickup'));
  if (!pickupEnabled) {
    return;
  }

  const systemQuestionKeys = new Set(['pickup zone', 'hotel name', 'hotel address']);
  for (const [index, row] of value.requiredQuestions.entries()) {
    if (!systemQuestionKeys.has(normalizeQuestion(row.question))) continue;
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['requiredQuestions', index, 'question'],
      message:
        'Pickup system questions are generated automatically. Remove manual duplicates from required questions.',
    });
  }
  for (const [index, row] of value.conditionalQuestions.entries()) {
    if (!systemQuestionKeys.has(normalizeQuestion(row.question))) continue;
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['conditionalQuestions', index, 'question'],
      message:
        'Pickup system questions are generated automatically. Remove manual duplicates from conditional questions.',
    });
  }
}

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
  subtitle: optionalTextSchema(500),
  status: superAdminTourStatusSchema,
  durationText: optionalTextSchema(200),
  currency: z.string().trim().min(1).max(10).default('TRY'),
  mainImage: optionalTextSchema(4000),
  gallery: z.array(z.string().trim().min(1).max(4000)).max(24).default([]),
  badge: optionalTextSchema(100),
  customTag: optionalTextSchema(100),
  videoUrl: optionalUrlSchema,
  verticalVideo: optionalUrlSchema,
  isFeatured: z.boolean().default(false),
  categoryId: z.string().trim().max(120).optional().nullable(),
  locationId: z.string().trim().max(120).optional().nullable(),
  destinationId: z.string().trim().max(120).optional().nullable(),
  description: z.string().trim().max(10000).optional().nullable(),
  highlights: multilineItemsSchema,
  includes: multilineItemsSchema,
  excludes: multilineItemsSchema,
  importantInfo: multilineItemsSchema,
  itinerary: z.unknown().optional().nullable(),
  tourContent: z.unknown().optional().nullable(),
});

export const superAdminTourStudioCreateSchema = superAdminTourStudioUpdateSchema
  .omit({
    tourId: true,
  })
  .superRefine((value, ctx) => {
    if (!value.categoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['categoryId'],
        message: 'Category is required to create the product shell.',
      });
    }

    if (!value.destinationId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['destinationId'],
        message: 'Destination is required to create the product shell.',
      });
    }

    if (!value.locationId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['locationId'],
        message: 'Location is required to create the product shell.',
      });
    }
  });

const refineOptionTravelerPricing = (
  value: {
    ageRangeIds: Array<(typeof superAdminTravelerCategoryValues)[number]>;
    travelerTypePricing: Array<{
      travelerType: (typeof superAdminTravelerCategoryValues)[number];
    }>;
    childMustBeWithAdult: boolean;
  },
  ctx: z.RefinementCtx
) => {
  const selectedAgeRangeIds = new Set(value.ageRangeIds);
  const travelerTypes = new Set<string>();

  for (const [index, row] of value.travelerTypePricing.entries()) {
    if (travelerTypes.has(row.travelerType)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['travelerTypePricing', index, 'travelerType'],
        message: 'Traveler categories can only be configured once per option.',
      });
    }
    travelerTypes.add(row.travelerType);

    if (selectedAgeRangeIds.size > 0 && !selectedAgeRangeIds.has(row.travelerType)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['travelerTypePricing', index, 'travelerType'],
        message: 'Traveler pricing must match a selected global age range.',
      });
    }
  }

  if (value.childMustBeWithAdult && !selectedAgeRangeIds.has('child')) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['childMustBeWithAdult'],
      message: 'Select the child traveler category before enabling the adult-accompaniment rule.',
    });
  }
};

const superAdminOptionStudioSchemaBase = z.object({
  tourId: z.string().min(1),
  optionId: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  status: z.string().trim().min(1).max(50),
  price: z.coerce.number().min(0),
  childPrice: z.coerce.number().min(0).optional().nullable(),
  infantPrice: z.coerce.number().min(0).optional().nullable(),
  originalPrice: z.coerce.number().min(0).optional().nullable(),
  discountPct: z.coerce.number().int().min(0).max(100).optional().nullable(),
  pricingType: superAdminOptionPricingBasisSchema.default('PER_PERSON'),
  ageRangeIds: z.array(superAdminTravelerCategorySchema).max(5).default([]),
  travelerTypePricing: z.array(optionTravelerTypePricingSchema).max(5).default([]),
  childMustBeWithAdult: z.boolean().default(false),
  isDefault: z.boolean().default(false),
  isPopular: z.boolean().default(false),
  reserveNowPay: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).optional().nullable(),
  greetingLang: z.string().trim().max(100).optional().nullable(),
  meetingPoint: z.string().trim().max(500).optional().nullable(),
  cancellationHrs: z.coerce.number().int().min(0).optional().nullable(),
  languages: multilineItemsSchema,
  timeSlots: multilineItemsSchema,
  summaryBullets: z.array(z.string().trim().min(1)).max(10).default([]),
  availabilityNote: z.string().trim().max(500).optional().nullable(),
  meetingOverride: meetingOverrideSchema,
  pickupZoneSelections: z.array(optionPickupZoneSelectionSchema).max(24).default([]),
  pricingTiers: z.array(pricingTierSchema).max(24).default([]),
  pricingDateBlocks: z.array(pricingDateBlockSchema).max(24).default([]),
  scheduleRules: optionScheduleRulesSchema,
  capacityRules: optionCapacityRulesSchema,
  policyOverrides: optionPolicyOverridesSchema,
  addons: z.array(optionAddonSchema).max(30).default([]),
  requiredQuestions: z.array(optionRequiredQuestionSchema).max(30).default([]),
  conditionalQuestions: z.array(optionConditionalQuestionSchema).max(30).default([]),
  optionContent: z.unknown().optional().nullable(),
});

const refineOptionStudioPayload = (
  value: {
    ageRangeIds: Array<(typeof superAdminTravelerCategoryValues)[number]>;
    travelerTypePricing: Array<{
      travelerType: (typeof superAdminTravelerCategoryValues)[number];
    }>;
    childMustBeWithAdult: boolean;
    requiredQuestions: Array<{ question: string }>;
    conditionalQuestions: Array<{ question: string }>;
    meetingOverride?: { pickupOverrideEnabled?: boolean | null } | null;
    pickupZoneSelections?: Array<{ zoneId: string }>;
    meetingPoint?: string | null;
  },
  ctx: z.RefinementCtx
) => {
  refineOptionTravelerPricing(value, ctx);
  refineOptionBookingQuestions(value, ctx);
};

export const superAdminOptionStudioUpdateSchema =
  superAdminOptionStudioSchemaBase.superRefine(refineOptionStudioPayload);

export const superAdminOptionStudioCreateSchema = superAdminOptionStudioSchemaBase
  .omit({
    optionId: true,
  })
  .superRefine(refineOptionStudioPayload);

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
  similarExperienceRules: z.unknown().optional().nullable(),
  homepageBlocks: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(120),
        type: z.string().trim().min(1).max(120),
        label: z.string().trim().min(1).max(200),
        isVisible: z.boolean().default(true),
        orderIndex: z.coerce.number().int().min(0).max(500),
        content: z.record(z.string(), z.unknown()).optional().nullable(),
        layout: z.record(z.string(), z.unknown()).optional().nullable(),
        state: z.enum(['draft', 'published']).default('draft'),
      })
    )
    .max(80)
    .default([]),
});

export const superAdminHomepageRollbackSchema = z.object({
  versionId: z.string().trim().min(1),
});

const optionalSettingsText = (max: number) =>
  z.string().trim().max(max, `Must be ${max} characters or fewer.`);
const optionalSettingsEmail = z.union([
  z.literal(''),
  z.string().trim().email('Enter a valid email address.'),
]);
const optionalSettingsUrl = z.union([z.literal(''), z.string().trim().url('Enter a valid URL.')]);
const seasonPresetIdSchema = z.enum(['winter', 'spring', 'summer', 'autumn']);

export const superAdminPickupZoneSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, 'Pickup zone key is required.')
    .max(80, 'Pickup zone key cannot exceed 80 characters.')
    .regex(/^[a-z0-9-]+$/, 'Pickup zone key must use lowercase letters, numbers, and dashes only.'),
  label: z.string().trim().min(1, 'Pickup zone label is required.').max(120),
  mapLabel: optionalTextSchema(180),
  mapMode: z.enum(['pin', 'polygon']).default('pin'),
  mapGeometry: optionalTextSchema(4000),
  defaultSurcharge: z.coerce.number().min(0).optional().nullable(),
  coverageNote: optionalTextSchema(240),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(500).default(0),
});

export const superAdminPickupZonesSchema = z
  .array(superAdminPickupZoneSchema)
  .max(80, 'Use up to 80 pickup zones.')
  .default([]);

export const superAdminReusableDatePlanSchema = z
  .object({
    id: z
      .string()
      .trim()
      .min(1, 'Date plan key is required.')
      .max(80, 'Date plan key cannot exceed 80 characters.')
      .regex(/^[a-z0-9-]+$/, 'Date plan key must use lowercase letters, numbers, and dashes only.'),
    label: z.string().trim().min(1, 'Date plan label is required.').max(120),
    description: optionalTextSchema(300),
    applicability: z.enum(['date_range', 'monthly', 'yearly']).default('date_range'),
    startDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
    endDate: optionalDateSchema,
    monthStart: z.coerce.number().int().min(1).max(12).optional().nullable(),
    monthEnd: z.coerce.number().int().min(1).max(12).optional().nullable(),
    daysOfWeek: z.array(weekdayCodeSchema).max(7).default([]),
    isActive: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(500).default(0),
  })
  .superRefine((value, ctx) => {
    if (value.applicability === 'monthly' || value.applicability === 'yearly') {
      if (value.monthStart == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['monthStart'],
          message: 'Month start is required for monthly and yearly plans.',
        });
      }
      if (value.monthEnd == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['monthEnd'],
          message: 'Month end is required for monthly and yearly plans.',
        });
      }
    }
  });

export const superAdminReusableDatePlansSchema = z
  .array(superAdminReusableDatePlanSchema)
  .max(80, 'Use up to 80 reusable date plans.')
  .default([]);

export const superAdminAgeRangeSchema = z
  .object({
    id: ageRangeBandSchema,
    label: z.string().trim().min(1, 'Age-range label is required.').max(80),
    minAge: z.coerce.number().int().min(0).max(120).optional().nullable(),
    maxAge: z.coerce.number().int().min(0).max(120).optional().nullable(),
    description: optionalTextSchema(200),
    isActive: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(500).default(0),
  })
  .superRefine((value, ctx) => {
    if (
      typeof value.minAge === 'number' &&
      typeof value.maxAge === 'number' &&
      value.maxAge < value.minAge
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxAge'],
        message: 'Max age must be greater than or equal to min age.',
      });
    }
  });

export const superAdminAgeRangesSchema = z
  .array(superAdminAgeRangeSchema)
  .max(12, 'Use up to 12 age ranges.')
  .default([]);

export const superAdminSeasonPresetSchema = z.object({
  id: seasonPresetIdSchema,
  label: z.string().trim().min(1, 'Season preset label is required.').max(80),
  description: optionalTextSchema(240),
  monthStart: z.coerce.number().int().min(1).max(12),
  monthEnd: z.coerce.number().int().min(1).max(12),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(500).default(0),
});

export const superAdminSeasonPresetsSchema = z
  .array(superAdminSeasonPresetSchema)
  .max(8, 'Use up to 8 season presets.')
  .default([]);

export const superAdminSettingsUpdateSchema = z.object({
  site_name: optionalSettingsText(120),
  contact_email: optionalSettingsEmail,
  whatsapp_number: optionalSettingsText(40),
  phone_number: optionalSettingsText(40),
  meta_description: optionalSettingsText(300),
  google_analytics_id: optionalSettingsText(60),
  google_tag_manager_id: optionalSettingsText(60),
  default_currency: optionalSettingsText(3),
  tursab_license: optionalSettingsText(60),
  company_address: optionalSettingsText(300),
  tripadvisor_url: optionalSettingsUrl,
});

export const superAdminFeatureFlagMutationSchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(2, 'Key must be at least 2 characters')
      .max(80, 'Key cannot exceed 80 characters')
      .regex(/^[a-z0-9-]+$/, 'Key must use lowercase letters, numbers, and dashes only'),
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
    description: z.string().trim().max(500).optional().nullable(),
    variants: z
      .array(z.string().trim().min(1).max(64))
      .min(1, 'At least one variant is required')
      .max(6, 'Use up to 6 variants'),
    allocation: z.record(z.string(), z.number().int().min(0).max(100)),
    isActive: z.boolean().default(false),
    startDate: z.union([z.string().datetime(), z.null()]).optional(),
    endDate: z.union([z.string().datetime(), z.null()]).optional(),
  })
  .superRefine((value, ctx) => {
    const normalizedVariants = value.variants.map((variant) => variant.trim()).filter(Boolean);
    const uniqueVariants = new Set(normalizedVariants);

    if (uniqueVariants.size !== normalizedVariants.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['variants'],
        message: 'Variant names must be unique.',
      });
    }

    const allocationKeys = Object.keys(value.allocation);

    if (allocationKeys.length !== normalizedVariants.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allocation'],
        message: 'Allocation entries must match the provided variants.',
      });
    }

    if (!normalizedVariants.every((variant) => allocationKeys.includes(variant))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allocation'],
        message: 'Every variant needs an allocation entry.',
      });
    }

    const totalAllocation = normalizedVariants.reduce(
      (sum, variant) => sum + (value.allocation[variant] ?? 0),
      0
    );

    if (totalAllocation !== 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allocation'],
        message: 'Allocation must total exactly 100%.',
      });
    }

    if (value.startDate && value.endDate && new Date(value.startDate) > new Date(value.endDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date must be after the start date.',
      });
    }
  });

const telemetryMetadataValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export const superAdminTelemetryEventSchema = z.object({
  type: z.enum(['page_view', 'route_performance', 'action']),
  name: z.string().trim().min(1).max(120),
  surface: z.string().trim().min(1).max(120),
  path: z.string().trim().min(1).max(300),
  search: z.string().trim().max(500).optional().nullable(),
  durationMs: z.number().min(0).max(120_000).optional().nullable(),
  metrics: z.record(z.string(), z.number().finite()).optional().nullable(),
  metadata: z.record(z.string(), telemetryMetadataValueSchema).optional().nullable(),
  occurredAt: z.string().datetime(),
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
export type SuperAdminSettingsUpdateInput = z.infer<typeof superAdminSettingsUpdateSchema>;
export type SuperAdminPickupZone = z.infer<typeof superAdminPickupZoneSchema>;
export type SuperAdminReusableDatePlan = z.infer<typeof superAdminReusableDatePlanSchema>;
export type SuperAdminAgeRange = z.infer<typeof superAdminAgeRangeSchema>;
export type SuperAdminSeasonPreset = z.infer<typeof superAdminSeasonPresetSchema>;
export type SuperAdminFeatureFlagMutationInput = z.infer<
  typeof superAdminFeatureFlagMutationSchema
>;
export type SuperAdminTelemetryEvent = z.infer<typeof superAdminTelemetryEventSchema>;
