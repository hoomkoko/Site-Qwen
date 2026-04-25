const test = require('node:test');
const assert = require('node:assert/strict');

test('super-admin tour create schema accepts a valid minimal draft', async () => {
  const { superAdminTourStudioCreateSchema } = require('../index.ts');

  const parsed = superAdminTourStudioCreateSchema.safeParse({
    title: 'Bosphorus Sunset Cruise',
    slug: 'bosphorus-sunset-cruise',
    status: 'draft',
    durationText: '2 hours',
    categoryId: 'cat_1',
    destinationId: 'dest_1',
    locationId: 'loc_1',
  });

  assert.equal(parsed.success, true);
});

test('super-admin tour schema accepts relative media asset paths for legacy drafts', async () => {
  const { superAdminTourStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminTourStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    title: 'Legacy Draft Tour',
    status: 'draft',
    videoUrl: '/uploads/tours/legacy-video.mp4',
    verticalVideo: 'public/uploads/tours/legacy-vertical.mp4',
  });

  assert.equal(parsed.success, true);
});

test('super-admin tour schema accepts YouTube and Instagram vertical video URLs', async () => {
  const { superAdminTourStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminTourStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    title: 'Social Video Tour',
    status: 'draft',
    videoUrl: 'https://www.youtube.com/watch?v=abc123xyz',
    verticalVideo: 'https://www.instagram.com/reel/CxYz123abc/',
  });

  assert.equal(parsed.success, true);
});

test('super-admin quick action schema rejects unsupported actions', async () => {
  const { superAdminTourQuickActionSchema } = require('../index.ts');

  const parsed = superAdminTourQuickActionSchema.safeParse({
    tourId: 'tour_123',
    action: 'publish-now',
  });

  assert.equal(parsed.success, false);
});

test('super-admin tour update schema accepts rich studio payloads', async () => {
  const { superAdminTourStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminTourStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    title: 'Bosphorus Sunset Cruise',
    slug: 'bosphorus-sunset-cruise',
    subtitle: 'Golden hour skyline views',
    status: 'draft',
    price: 75,
    adultPrice: 75,
    childPrice: 45,
    infantPrice: 0,
    adultDiscount: 10,
    basePriceDiscount: 10,
    durationText: '2 hours',
    durationHours: 2,
    pricingType: 'PER_PERSON',
    currency: 'TRY',
    capacity: 24,
    mainImage: 'https://example.com/hero.jpg',
    gallery: ['https://example.com/hero.jpg', 'https://example.com/gallery-1.jpg'],
    badge: 'Best Seller',
    customTag: 'Likely to sell out',
    videoUrl: 'https://example.com/video.mp4',
    verticalVideo: 'https://example.com/vertical.mp4',
    isFeatured: true,
    isGroupPackage: false,
    comboDiscount: 5,
    categoryId: 'cat_1',
    locationId: 'loc_1',
    description: 'A calm premium cruise with skyline views.',
    highlights: ['Sunset timing', 'Premium deck', 'Welcome drink'],
    includes: ['Cruise', 'Welcome drink'],
    excludes: ['Hotel pickup'],
    importantInfo: ['Arrive 15 minutes early'],
    itinerary: [{ title: 'Harbor', description: 'Board the yacht' }],
    bookingQuestions: [{ question: 'Guest full name', required: true }],
    addons: [{ label: 'Hotel pickup', price: 15, perPerson: false }],
    guideInfo: { hasGuides: true, supportedLangs: [{ language: 'English', inPerson: true }] },
    meetingInfo: { meetingType: 'MEETING_POINT', meetingPoints: [{ address: 'Kabatas Pier' }] },
    tourContent: { seo: { metaTitle: 'Bosphorus Sunset Cruise | SeaLand' } },
    startDate: '2026-04-20',
    endDate: '2026-11-01',
  });

  assert.equal(parsed.success, true);
});

test('super-admin option update schema accepts release-grade pricing metadata', async () => {
  const { superAdminOptionStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    optionId: 'opt_456',
    title: 'Sunset deck seating',
    description: 'Front-row skyline views with welcome drink.',
    status: 'draft',
    price: 95,
    childPrice: 55,
    infantPrice: 0,
    originalPrice: 110,
    discountPct: 14,
    pricingType: 'PER_PERSON',
    ageRangeIds: ['adult', 'child', 'infant', 'senior'],
    travelerTypePricing: [
      { travelerType: 'adult', ageRangeId: 'adult', label: 'Adult', price: 95 },
      { travelerType: 'child', ageRangeId: 'child', label: 'Child', price: 55 },
      { travelerType: 'infant', ageRangeId: 'infant', label: 'Infant', price: 0, isFree: true },
      { travelerType: 'senior', ageRangeId: 'senior', label: 'Senior', price: 80 },
    ],
    childMustBeWithAdult: true,
    isDefault: true,
    isPopular: true,
    reserveNowPay: true,
    sortOrder: 0,
    greetingLang: 'English',
    meetingPoint: 'Kabatas Pier',
    cancellationHrs: 24,
    languages: ['English', 'Turkish'],
    timeSlots: ['18:00', '20:00'],
    meetingOverride: {
      label: 'VIP boarding point',
      address: 'Kabatas Pier Gate 3',
      instructions: 'Show voucher to the dock staff.',
      lat: 41.0311,
      lng: 28.9876,
      mapUrl: 'https://example.com/map',
      pickupOverrideEnabled: false,
    },
    pricingTiers: [
      { label: 'Adult', amount: 95, kind: 'adult', description: 'Standard adult price' },
      {
        label: 'Capacity warning threshold',
        amount: 8,
        kind: 'capacity-rule',
        metadata: { threshold: 8 },
      },
    ],
    scheduleRules: {
      timezone: 'Europe/Istanbul',
      recurrence: {
        frequency: 'selected_days',
        interval: 1,
        daysOfWeek: ['MO', 'WE', 'FR'],
        startDate: '2026-05-01',
        endDate: '2026-10-31',
        bookingCutoffHours: 6,
      },
      operatingWindows: [
        {
          label: 'Sunset boarding',
          startTime: '18:30',
          endTime: '20:30',
          daysOfWeek: ['MO', 'WE', 'FR'],
          note: 'Primary evening departure',
        },
      ],
      blackoutDates: [
        {
          startDate: '2026-07-20',
          endDate: '2026-07-22',
          reason: 'Fleet maintenance',
          scope: 'no-sale',
        },
      ],
    },
    capacityRules: {
      mode: 'per_time_slot',
      minGuests: 2,
      maxGuests: 24,
      perBookingMax: 8,
    },
    policyOverrides: {
      weatherPolicy: 'Option can shift to indoor lounge seating in heavy wind.',
      childPolicy: 'Children under 6 must remain with an adult at all times.',
      accessibilityPolicy: 'Wheelchair boarding requires 24h notice.',
      lateArrivalPolicy: 'no_show',
      reschedulePolicy: 'One free reschedule up to 24h before departure.',
      privateBookingPolicy: 'Private buyout requests require manual review.',
    },
    addons: [
      { label: 'Hotel transfer', amount: 15, pricingMode: 'per_booking' },
      { label: 'Drink package', amount: 8, pricingMode: 'per_person' },
      { label: 'Photo package', amount: 25, pricingMode: 'quantity_based' },
    ],
    optionContent: {
      identity: {
        internalLabel: 'SUNSET_DECK_V1',
        privateFlag: false,
      },
      guestExperience: {
        addons: [{ label: 'Hotel transfer', amount: 15, pricingMode: 'one-time' }],
      },
    },
  });

  assert.equal(parsed.success, true);
});

test('super-admin option update schema accepts group pricing without traveler categories', async () => {
  const { superAdminOptionStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    optionId: 'opt_group',
    title: 'Private yacht charter',
    description: 'Private group experience.',
    status: 'draft',
    price: 500,
    childPrice: null,
    infantPrice: null,
    originalPrice: null,
    discountPct: null,
    pricingType: 'PER_GROUP',
    ageRangeIds: [],
    travelerTypePricing: [],
    childMustBeWithAdult: false,
    isDefault: false,
    isPopular: false,
    reserveNowPay: true,
    languages: ['English'],
    timeSlots: ['10:00'],
    meetingPoint: 'Marina gate',
    pricingTiers: [
      {
        label: 'Group size 1-4',
        amount: 500,
        kind: 'group_size',
        minPartySize: 1,
        maxPartySize: 4,
      },
    ],
    capacityRules: {
      mode: 'per_time_slot',
      minGuests: 1,
      maxGuests: 8,
      perBookingMax: 2,
    },
    addons: [],
  });

  assert.equal(parsed.success, true);
});

test('super-admin option update schema accepts unlabeled schedule windows with time rules', async () => {
  const { superAdminOptionStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    optionId: 'opt_456',
    title: 'Morning cruise',
    status: 'draft',
    price: 95,
    pricingType: 'PER_PERSON',
    ageRangeIds: ['adult'],
    travelerTypePricing: [{ travelerType: 'adult', ageRangeId: 'adult', price: 95 }],
    languages: ['English'],
    pricingTiers: [],
    scheduleRules: {
      recurrence: {
        frequency: 'selected_days',
        daysOfWeek: ['MO', 'WE', 'FR'],
        startDate: '2026-05-28',
      },
      operatingWindows: [
        {
          startTime: '08:30',
          endTime: '12:30',
          daysOfWeek: ['MO', 'WE', 'FR'],
        },
      ],
      blackoutDates: [],
    },
  });

  assert.equal(parsed.success, true);
});

test('option update schema rejects deprecated refund-tier policy fields', async () => {
  const { superAdminOptionStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    optionId: 'opt_456',
    title: 'Sunset deck seating',
    status: 'draft',
    price: 95,
    pricingType: 'PER_PERSON',
    ageRangeIds: ['adult'],
    travelerTypePricing: [{ travelerType: 'adult', ageRangeId: 'adult', price: 95 }],
    languages: ['English'],
    pricingTiers: [],
    policyOverrides: {
      partialRefundHours: 24,
    },
  });

  assert.equal(parsed.success, false);
});

test('option update schema rejects unsupported late-arrival policy values', async () => {
  const { superAdminOptionStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    optionId: 'opt_456',
    title: 'Sunset deck seating',
    status: 'draft',
    price: 95,
    pricingType: 'PER_PERSON',
    ageRangeIds: ['adult'],
    travelerTypePricing: [{ travelerType: 'adult', ageRangeId: 'adult', price: 95 }],
    languages: ['English'],
    pricingTiers: [],
    policyOverrides: {
      lateArrivalPolicy: 'boarding closes 10 minutes before departure',
    },
  });

  assert.equal(parsed.success, false);
});

test('option update schema rejects non-canonical add-on pricing modes', async () => {
  const { superAdminOptionStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    optionId: 'opt_456',
    title: 'Sunset deck seating',
    status: 'draft',
    price: 95,
    pricingType: 'PER_PERSON',
    ageRangeIds: ['adult'],
    travelerTypePricing: [{ travelerType: 'adult', ageRangeId: 'adult', price: 95 }],
    languages: ['English'],
    addons: [{ label: 'Hotel transfer', amount: 15, pricingMode: 'one_time' }],
    requiredQuestions: [],
    conditionalQuestions: [],
    pricingTiers: [],
  });

  assert.equal(parsed.success, false);
});

test('option update schema rejects child accompaniment without child traveler category', async () => {
  const { superAdminOptionStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    optionId: 'opt_456',
    title: 'VIP Lounge',
    status: 'draft',
    price: 180,
    pricingType: 'PER_GROUP',
    ageRangeIds: ['adult'],
    travelerTypePricing: [{ travelerType: 'adult', ageRangeId: 'adult', price: 180 }],
    childMustBeWithAdult: true,
    languages: [],
    timeSlots: [],
    pricingTiers: [],
  });

  assert.equal(parsed.success, false);
});

test('option update schema accepts structured booking-question field types and visibility rules', async () => {
  const { superAdminOptionStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    optionId: 'opt_456',
    title: 'Family Cruise',
    status: 'draft',
    price: 120,
    pricingType: 'PER_PERSON',
    ageRangeIds: ['adult', 'child'],
    travelerTypePricing: [
      { travelerType: 'adult', ageRangeId: 'adult', price: 120 },
      { travelerType: 'child', ageRangeId: 'child', price: 80 },
    ],
    languages: ['English'],
    requiredQuestions: [
      {
        question: 'Lead traveler full name',
        questionType: 'short_text',
        required: true,
        scope: 'booking',
      },
      {
        question: 'Preferred snack',
        questionType: 'single_select',
        selectOptions: ['Fruit', 'Sandwich'],
        required: true,
        scope: 'booking',
      },
      {
        question: 'Traveler count confirmation',
        questionType: 'number',
        required: true,
        scope: 'booking',
      },
    ],
    conditionalQuestions: [
      {
        question: 'Need child seat?',
        questionType: 'yes_no',
        visibilityRule: 'logistics_mode_pickup',
        required: false,
        scope: 'booking',
      },
    ],
    meetingOverride: {
      pickupOverrideEnabled: true,
    },
    pricingTiers: [],
  });

  assert.equal(parsed.success, true);
});

test('option update schema rejects manual pickup-system booking questions when pickup is enabled', async () => {
  const { superAdminOptionStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    optionId: 'opt_456',
    title: 'Pickup Cruise',
    status: 'draft',
    price: 90,
    pricingType: 'PER_PERSON',
    ageRangeIds: ['adult'],
    travelerTypePricing: [{ travelerType: 'adult', ageRangeId: 'adult', price: 90 }],
    languages: ['English'],
    requiredQuestions: [
      { question: 'Hotel name', questionType: 'short_text', required: true, scope: 'booking' },
    ],
    conditionalQuestions: [],
    meetingOverride: {
      pickupOverrideEnabled: true,
    },
    pricingTiers: [],
  });

  assert.equal(parsed.success, false);
});

test('normalizeMultilineInput trims blank rows', async () => {
  const { normalizeMultilineInput } = require('../index.ts');

  const result = normalizeMultilineInput(' First line \n\nSecond line\r\n  Third line  ');

  assert.deepEqual(result, ['First line', 'Second line', 'Third line']);
});

test('global module schemas accept age ranges and season presets', async () => {
  const {
    superAdminReusableDatePlansSchema,
    superAdminAgeRangesSchema,
    superAdminSeasonPresetsSchema,
  } = require('../index.ts');

  const seasonPlans = superAdminReusableDatePlansSchema.safeParse([
    {
      id: 'summer-2026',
      label: 'Summer 2026',
      applicability: 'yearly',
      startDate: '2026-06-01',
      endDate: '2026-09-30',
      monthStart: 6,
      monthEnd: 9,
      daysOfWeek: ['MO', 'WE', 'FR'],
      isActive: true,
      sortOrder: 10,
    },
  ]);
  const ageRanges = superAdminAgeRangesSchema.safeParse([
    { id: 'adult', label: 'Adult', minAge: 12, maxAge: 64, isActive: true, sortOrder: 10 },
    { id: 'child', label: 'Child', minAge: 3, maxAge: 11, isActive: true, sortOrder: 20 },
  ]);
  const seasonPresets = superAdminSeasonPresetsSchema.safeParse([
    {
      id: 'summer',
      label: 'Summer',
      monthStart: 6,
      monthEnd: 8,
      isActive: true,
      sortOrder: 10,
    },
  ]);

  assert.equal(seasonPlans.success, true);
  assert.equal(ageRanges.success, true);
  assert.equal(seasonPresets.success, true);
});
