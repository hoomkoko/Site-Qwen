import { describe, expect, it } from 'vitest';

import {
  SYSTEM_HOTEL_NAME_QUESTION,
  SYSTEM_PICKUP_ZONE_QUESTION,
  buildOptionSystemQuestions,
  getOptionPickupZoneIds,
  getOptionReusableDatePlanIds,
  parsePickupZonesSetting,
  parseReusableDatePlansSetting,
} from './operational-master-data';

describe('operational-master-data', () => {
  it('parses and sorts pickup zones and reusable date plans from settings payloads', () => {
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
          startDate: '2026-06-01',
          endDate: '2026-09-30',
          daysOfWeek: ['MO', 'WE', 'FR'],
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
  });

  it('extracts option master-data references and adds pickup system questions', () => {
    const optionContent = {
      operations: {
        pickupZoneIds: ['besiktas', 'kadikoy'],
        datePlanIds: ['summer-2026'],
      },
    };

    expect(getOptionPickupZoneIds(optionContent)).toEqual(['besiktas', 'kadikoy']);
    expect(getOptionReusableDatePlanIds(optionContent)).toEqual(['summer-2026']);
    expect(
      buildOptionSystemQuestions(optionContent, true).map((question) => question.question)
    ).toEqual([SYSTEM_PICKUP_ZONE_QUESTION, SYSTEM_HOTEL_NAME_QUESTION]);
  });
});
