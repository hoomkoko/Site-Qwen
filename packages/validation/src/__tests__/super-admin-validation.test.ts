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

test('super-admin quick action schema rejects unsupported actions', async () => {
  const { superAdminTourQuickActionSchema } = require('../index.ts');

  const parsed = superAdminTourQuickActionSchema.safeParse({
    tourId: 'tour_123',
    action: 'publish-now',
  });

  assert.equal(parsed.success, false);
});

test('normalizeMultilineInput trims blank rows', async () => {
  const { normalizeMultilineInput } = require('../index.ts');

  const result = normalizeMultilineInput(' First line \n\nSecond line\r\n  Third line  ');

  assert.deepEqual(result, ['First line', 'Second line', 'Third line']);
});
