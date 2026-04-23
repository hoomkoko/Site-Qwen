import { describe, expect, it } from 'vitest';

import { resolveOptionContent } from './option-content';

describe('option-content', () => {
  it('resolves legacy option content buckets into the canonical editor model', () => {
    const resolved = resolveOptionContent({
      identity: {
        internalLabel: 'ops-shared',
        privateFlag: false,
      },
      addonsAndQuestions: {
        addons: [{ label: 'Hotel pickup', amount: 15, pricingMode: 'one_time' }],
        requiredQuestions: [{ question: 'Hotel name', hint: 'Needed for pickup' }],
        conditionalQuestions: [{ question: 'Child age', condition: 'when childCount > 0' }],
      },
      release: {
        manualSoldOutOverride: true,
      },
      policy: {
        ageRestrictionOverride: '12+',
      },
    });

    expect(resolved.identity).toMatchObject({
      internalLabel: 'ops-shared',
    });
    expect(resolved.merchandising).toBeNull();
    expect(resolved.guestExperience).toMatchObject({
      addons: [{ label: 'Hotel pickup', amount: 15, pricingMode: 'one_time' }],
      requiredQuestions: [{ question: 'Hotel name', hint: 'Needed for pickup' }],
      conditionalQuestions: [{ question: 'Child age', condition: 'when childCount > 0' }],
    });
    expect(resolved.release).toMatchObject({
      manualSoldOutOverride: true,
    });
    expect(resolved.policyMeta).toMatchObject({
      ageRestrictionOverride: '12+',
    });
  });
});
