import { describe, expect, it } from 'vitest';

import { buildViewModel } from './useTourPdpViewModel';

const text = (_key: string, fallback: string) => fallback;

describe('buildViewModel canonical PDP aggregation', () => {
  it('uses saved tourOptions and ignores legacy option/add-on/question fallback shapes', () => {
    const vm = buildViewModel(
      {
        id: 'tour-1',
        slug: 'bosphorus',
        title: 'Bosphorus Cruise',
        subtitle: 'Admin subtitle',
        description: 'Canonical PDP description',
        fullDesc: 'Legacy full description',
        mainImage: '/media/hero.jpg',
        image: '/legacy/image.jpg',
        gallery: ['/media/gallery-1.jpg'],
        includes: ['Guide'],
        inclusions: ['Legacy inclusion'],
        excludes: ['Drinks'],
        exclusions: ['Legacy exclusion'],
        addons: [{ id: 'legacy-addon', label: 'Legacy addon', price: 999 }],
        bookingQuestions: [{ question: 'Legacy question' }],
        options: [
          {
            id: 'legacy-option',
            title: 'Legacy option',
            price: 1,
            status: 'active',
          },
        ],
        tourOptions: [
          {
            id: 'canonical-option',
            title: 'Sunset option',
            price: 120,
            childPrice: 60,
            pricingType: 'PER_PERSON',
            status: 'active',
            isDefault: true,
            languages: ['English'],
            optionContent: {
              pricing: {
                travelerTypePricing: [
                  { travelerType: 'adult', label: 'Adult', price: 120 },
                  { travelerType: 'infant', label: 'Infant', price: 0, isFree: true },
                ],
              },
              guestExperience: {
                addons: [{ id: 'canonical-addon', label: 'Lunch', amount: 20 }],
                requiredQuestions: [{ question: 'Hotel name', required: true }],
              },
            },
          },
        ],
      },
      [],
      [],
      'tour-1',
      text
    );

    expect(vm.options).toHaveLength(1);
    expect(vm.options[0].id).toBe('canonical-option');
    expect(vm.media.hero).toBe('/media/hero.jpg');
    expect(vm.media.gallery).not.toContain('/legacy/image.jpg');
    expect(vm.content.descriptionHtml).toBe('Canonical PDP description');
    expect(vm.content.inclusions).toEqual(['Guide']);
    expect(vm.content.exclusions).toEqual(['Drinks']);
    expect(vm.addons.map((addon) => addon.id)).toEqual(['canonical-addon']);
    expect(vm.bookingQuestions.map((question) => question.question)).toEqual(['Hotel name']);
    expect(vm.options[0].infantPrice).toBe(0);
  });

  it('derives pricing summary from active canonical options deterministically', () => {
    const vm = buildViewModel(
      {
        id: 'tour-1',
        slug: 'bosphorus',
        title: 'Bosphorus Cruise',
        price: 999,
        pricingType: 'PER_PERSON',
        tourOptions: [
          {
            id: 'default-option',
            title: 'Default',
            price: 200,
            pricingType: 'PER_PERSON',
            status: 'active',
            isDefault: true,
            sortOrder: 0,
          },
          {
            id: 'lower-option',
            title: 'Lower priced',
            price: 150,
            pricingType: 'PER_PACKAGE',
            status: 'active',
            isDefault: false,
            sortOrder: 1,
          },
        ],
      },
      [],
      [],
      'tour-1',
      text
    );

    expect(vm.options[0].id).toBe('default-option');
    expect(vm.pricing.fromPrice).toBe(150);
    expect(vm.pricing.pricingType).toBe('PER_PACKAGE');
    expect(vm.pricing.isGroupPackage).toBe(true);
  });

  it('normalizes super-admin category pricing tiers for the PDP', () => {
    const vm = buildViewModel(
      {
        id: 'tour-1',
        slug: 'bosphorus',
        title: 'Bosphorus Cruise',
        tourOptions: [
          {
            id: 'category-option',
            title: 'Category priced option',
            price: 120,
            childPrice: 75,
            pricingType: 'PER_PERSON',
            status: 'active',
            isDefault: true,
            optionContent: {
              pricing: {
                pricingCategoryMode: 'category_based',
                pricingCategories: [
                  {
                    id: 'adult',
                    label: 'Adult',
                    travelerType: 'adult',
                    minAge: 8,
                    maxAge: 99,
                    permitted: true,
                    freeOfCharge: false,
                  },
                  {
                    id: 'infant',
                    label: 'Infant',
                    travelerType: 'infant',
                    minAge: 0,
                    maxAge: 2,
                    permitted: true,
                    freeOfCharge: true,
                    mustBeAccompanied: true,
                  },
                ],
                travelerTypePricing: [
                  { travelerType: 'adult', label: 'Adult', price: 120 },
                  { travelerType: 'infant', label: 'Infant', price: 0, isFree: true },
                ],
                categoryPriceTiers: [
                  {
                    categoryId: 'adult',
                    minPartySize: 1,
                    maxPartySize: 10,
                    customerPays: 120,
                    commissionPercent: 30,
                  },
                  {
                    categoryId: 'infant',
                    minPartySize: 1,
                    maxPartySize: 10,
                    customerPays: 0,
                    commissionPercent: 30,
                  },
                ],
              },
            },
          },
        ],
      },
      [],
      [],
      'tour-1',
      text
    );

    expect(
      vm.options[0].travelerTypePricing.find((row) => row.travelerType === 'infant')
    ).toMatchObject({
      isFree: true,
      minAge: 0,
      maxAge: 2,
      mustBeAccompanied: true,
    });
    expect(vm.options[0].pricingTiers).toEqual([
      expect.objectContaining({
        label: 'Adult',
        amount: 120,
        minPartySize: 1,
        maxPartySize: 10,
        commissionPercent: 30,
      }),
      expect.objectContaining({
        label: 'Infant',
        amount: 0,
        description: 'Free of charge',
      }),
    ]);
  });

  it('keeps draft option rows sellable but hides inactive and archived rows', () => {
    const vm = buildViewModel(
      {
        id: 'tour-1',
        slug: 'bosphorus',
        title: 'Bosphorus Cruise',
        price: 999,
        pricingType: 'PER_PERSON',
        tourOptions: [
          {
            id: 'draft-option',
            title: 'Draft sellable option',
            price: 150,
            pricingType: 'PER_PERSON',
            status: 'draft',
            isDefault: true,
            sortOrder: 0,
          },
          {
            id: 'inactive-option',
            title: 'Inactive option',
            price: 100,
            pricingType: 'PER_PERSON',
            status: 'inactive',
            sortOrder: 1,
          },
          {
            id: 'archived-option',
            title: 'Archived option',
            price: 80,
            pricingType: 'PER_PERSON',
            status: 'archived',
            sortOrder: 2,
          },
        ],
      },
      [],
      [],
      'tour-1',
      text
    );

    expect(vm.options.map((option) => option.id)).toEqual(['draft-option']);
    expect(vm.pricing.fromPrice).toBe(150);
  });

  it('keeps distinct configured option rows even when merchandising details match', () => {
    const vm = buildViewModel(
      {
        id: 'tour-1',
        slug: 'bosphorus',
        title: 'Bosphorus Cruise',
        price: 999,
        tourOptions: [
          {
            id: 'run-1',
            title: 'Morning cruise',
            price: 80,
            pricingType: 'PER_PERSON',
            status: 'active',
            sortOrder: 1,
            timeSlots: ['09:00'],
            scheduleRules: {
              recurrence: { frequency: 'daily', startDate: '2026-05-01', endDate: '2026-05-01' },
              operatingWindows: [{ startTime: '09:00', daysOfWeek: [] }],
            },
          },
          {
            id: 'run-2',
            title: 'Morning cruise',
            price: 80,
            pricingType: 'PER_PERSON',
            status: 'active',
            sortOrder: 2,
            timeSlots: ['09:00'],
            scheduleRules: {
              recurrence: { frequency: 'daily', startDate: '2026-05-02', endDate: '2026-05-02' },
              operatingWindows: [{ startTime: '09:00', daysOfWeek: [] }],
            },
          },
        ],
      },
      [],
      [],
      'tour-1',
      text
    );

    expect(vm.options).toHaveLength(2);
    expect(vm.options.map((option) => option.id)).toEqual(['run-1', 'run-2']);
    expect(vm.options.map((option) => option.title)).toEqual(['Morning cruise', 'Morning cruise']);
  });
});
