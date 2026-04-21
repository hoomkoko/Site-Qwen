import { describe, expect, it } from 'vitest';

import {
  SYSTEM_HOTEL_ADDRESS_QUESTION,
  SYSTEM_HOTEL_NAME_QUESTION,
  SYSTEM_PICKUP_ZONE_QUESTION,
  buildOptionSystemQuestions,
  getOptionAgeRangeIds,
  getOptionPickupZoneIds,
  getOptionReusableDatePlanIds,
  getOptionSeasonPresetIds,
  parseAgeRangesSetting,
  parsePickupZonesSetting,
  parseReusableDatePlansSetting,
  parseSeasonPresetsSetting,
} from './operational-master-data';

describe('operational-master-data', () => {
  it('parses and sorts pickup zones, season plans, age ranges, and presets', () => {
    const pickupZones = parsePickupZonesSetting(
      JSON.stringify([
        { id: 'kadikoy', label: 'Kadikoy', sortOrder: 20, isActive: true },
        { id: 'besiktas', label: 'Besiktas', sortOrder: 10, isActive: true },
      ])
    );
    const datePlans = parseReusableDatePlansSetting(
      JSON.stringify([
        {
          id: 'summer-2026',
          label: 'Summer 2026',
          applicability: 'yearly',
          startDate: '2026-06-01',
          endDate: '2026-09-30',
          monthStart: 6,
          monthEnd: 9,
          daysOfWeek: ['MO', 'WE', 'FR'],
          sortOrder: 10,
          isActive: true,
        },
      ])
    );
    const ageRanges = parseAgeRangesSetting(
      JSON.stringify([
        {
          id: 'child',
          label: 'Child',
          minAge: 3,
          maxAge: 11,
          sortOrder: 20,
          isActive: true,
        },
        {
          id: 'adult',
          label: 'Adult',
          minAge: 12,
          maxAge: 64,
          sortOrder: 10,
          isActive: true,
        },
      ])
    );
    const seasonPresets = parseSeasonPresetsSetting(
      JSON.stringify([
        {
          id: 'summer',
          label: 'Summer',
          monthStart: 6,
          monthEnd: 8,
          sortOrder: 30,
          isActive: true,
        },
        {
          id: 'winter',
          label: 'Winter',
          monthStart: 12,
          monthEnd: 2,
          sortOrder: 10,
          isActive: true,
        },
      ])
    );

    expect(pickupZones.map((zone) => zone.id)).toEqual(['besiktas', 'kadikoy']);
    expect(datePlans[0]).toMatchObject({
      id: 'summer-2026',
      daysOfWeek: ['MO', 'WE', 'FR'],
    });
    expect(ageRanges.map((range) => range.id)).toEqual(['adult', 'child']);
    expect(seasonPresets.map((preset) => preset.id)).toEqual(['winter', 'summer']);
  });

  it('extracts option master-data references and adds pickup system questions', () => {
    const optionContent = {
      pricing: {
        ageRangeIds: ['adult', 'child'],
        travelerTypePricing: [
          { travelerType: 'adult', price: 95 },
          { travelerType: 'child', price: 55 },
        ],
      },
      operations: {
        pickupZoneIds: ['besiktas', 'kadikoy'],
        datePlanIds: ['summer-2026'],
        seasonPresetIds: ['summer'],
      },
    };

    expect(getOptionPickupZoneIds(optionContent)).toEqual(['besiktas', 'kadikoy']);
    expect(getOptionReusableDatePlanIds(optionContent)).toEqual(['summer-2026']);
    expect(getOptionAgeRangeIds(optionContent)).toEqual(['adult', 'child']);
    expect(getOptionSeasonPresetIds(optionContent)).toEqual(['summer']);
    expect(
      buildOptionSystemQuestions(optionContent, true).map((question) => question.question)
    ).toEqual([
      SYSTEM_PICKUP_ZONE_QUESTION,
      SYSTEM_HOTEL_NAME_QUESTION,
      SYSTEM_HOTEL_ADDRESS_QUESTION,
    ]);
  });
});
