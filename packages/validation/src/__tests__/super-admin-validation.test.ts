const test = require('node:test');
const assert = require('node:assert/strict');

test('super-admin tour create schema accepts a valid minimal draft', async () => {
  const { superAdminTourStudioCreateSchema } = require('../index.ts');

  const parsed = superAdminTourStudioCreateSchema.safeParse({
    title: 'Bosphorus Sunset Cruise',
    subtitle: 'Golden hour skyline views',
    status: 'draft',
    price: 75,
    adultPrice: 75,
    childPrice: 45,
    durationText: '2 hours',
    pricingType: 'PER_PERSON',
    mainImage: 'https://example.com/hero.jpg',
    isFeatured: true,
    description: 'A calm premium cruise with skyline views.',
    highlights: ['Sunset timing', 'Premium deck', 'Welcome drink'],
    includes: ['Cruise', 'Welcome drink'],
    excludes: ['Hotel pickup'],
    importantInfo: ['Arrive 15 minutes early'],
  });

  assert.equal(parsed.success, true);
});

test('super-admin tour create schema accepts structured release payloads', async () => {
  const { superAdminTourStudioCreateSchema } = require('../index.ts');

  const parsed = superAdminTourStudioCreateSchema.safeParse({
    title: 'Istanbul Skyline by Helicopter',
    slug: 'istanbul-skyline-by-helicopter',
    subtitle: 'Private aerial route with Bosphorus highlights',
    status: 'draft',
    price: 290,
    adultPrice: 290,
    childPrice: 190,
    infantPrice: 0,
    adultDiscount: 10,
    childDiscount: 5,
    basePriceDiscount: 8,
    otaPrice: 320,
    durationText: '45 minutes',
    durationHours: 0.75,
    pricingType: 'PER_PERSON',
    currency: 'TRY',
    capacity: 6,
    mainImage: 'https://example.com/hero.jpg',
    videoUrl: 'https://example.com/video.mp4',
    verticalVideo: 'https://example.com/reel.mp4',
    sideImages: ['https://example.com/side-1.jpg'],
    gallery: ['https://example.com/gallery-1.jpg', 'https://example.com/gallery-2.jpg'],
    badge: 'Best seller',
    customTag: 'Helicopter',
    isFeatured: true,
    isGroupPackage: true,
    packageTourIds: ['tour_1', 'tour_2'],
    comboDiscount: 12,
    categoryId: 'category_1',
    locationId: 'location_1',
    startDate: '2026-05-01',
    endDate: '2026-10-31',
    description: 'Premium helicopter route with concierge boarding.',
    highlights: ['Helicopter ride', 'Skyline route', 'Private cabin'],
    includes: ['Flight', 'Headset'],
    excludes: ['Hotel transfer'],
    importantInfo: ['Passport required'],
    itinerary: [{ title: 'Takeoff' }, { title: 'Bosphorus pass' }],
    bookingQuestions: [{ id: 'passport_name', required: true }],
    addons: [{ id: 'hotel-transfer', price: 40 }],
    guideInfo: { supportedLangs: [{ language: 'English' }, { language: 'Turkish' }] },
    meetingInfo: { meetingType: 'MEET', meetingPoints: [{ label: 'Heliport' }] },
    tourContent: { important: { whatToBring: ['Passport'] } },
    durationParams: { unit: 'minute', value: 45 },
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

test('super-admin option schema accepts release-critical controls', async () => {
  const { superAdminOptionStudioUpdateSchema } = require('../index.ts');

  const parsed = superAdminOptionStudioUpdateSchema.safeParse({
    tourId: 'tour_123',
    optionId: 'option_456',
    title: 'Sunset departure',
    description: 'Late-day route with golden hour timing.',
    status: 'active',
    price: 120,
    childPrice: 80,
    originalPrice: 150,
    discountPct: 20,
    pricingType: 'PER_PERSON',
    isDefault: true,
    isPopular: true,
    reserveNowPay: true,
    greetingLang: 'English',
    meetingPoint: 'Karakoy Pier',
    cancellationHrs: 24,
    sortOrder: 1,
    availabilityNote: 'Runs daily except severe wind conditions.',
    languages: ['English', 'Turkish'],
    timeSlots: ['09:00', '18:30'],
    summaryBullets: ['Golden hour skyline', 'Small group'],
    meetingOverride: {
      label: 'Pier check-in',
      address: 'Karakoy, Istanbul',
      instructions: 'Arrive 20 minutes early.',
      lat: 41.0242,
      lng: 28.9744,
      mapUrl: 'https://example.com/map',
    },
    pricingTiers: [
      { label: 'Adult', amount: 120, kind: 'adult' },
      { label: 'Child', amount: 80, kind: 'child', description: 'Ages 6-11' },
    ],
  });

  assert.equal(parsed.success, true);
});

test('normalizeMultilineInput trims blank rows', async () => {
  const { normalizeMultilineInput } = require('../index.ts');

  const result = normalizeMultilineInput(' First line \n\nSecond line\r\n  Third line  ');

  assert.deepEqual(result, ['First line', 'Second line', 'Third line']);
});
