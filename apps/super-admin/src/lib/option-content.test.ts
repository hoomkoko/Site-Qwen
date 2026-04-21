import { describe, expect, it } from 'vitest';

import { resolveOptionContent } from './option-content';

describe('option-content', () => {
  it('resolves legacy option content buckets into the canonical editor model', () => {
    const resolved = resolveOptionContent({
      identity: {
        internalLabel: 'ops-shared',
        optionType: 'shared',
        privateFlag: false,
        premiumFlag: true,
      },
      sellableSummary: {
        variantLabel: 'Shared',
        merchandisingBadgeOverride: 'Best seller',
        differenceFromBase: 'Open-group departure',
      },
      languageGuide: {
        guideModeNotes: 'Live guide on board',
        channelVisibilityLanguages: ['English', 'Turkish'],
      },
      addonsAndQuestions: {
        ctaCopy: 'Reserve shared option',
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
      optionType: 'shared',
      premiumFlag: true,
    });
    expect(resolved.merchandising).toMatchObject({
      variantLabel: 'Shared',
      merchandisingBadgeOverride: 'Best seller',
      ctaCopy: 'Reserve shared option',
    });
    expect(resolved.merchandising).not.toHaveProperty('addons');
    expect(resolved.merchandising).not.toHaveProperty('requiredQuestions');
    expect(resolved.guestExperience).toMatchObject({
      guideModeNotes: 'Live guide on board',
      channelVisibilityLanguages: ['English', 'Turkish'],
      addons: [{ label: 'Hotel pickup', amount: 15, pricingMode: 'one_time' }],
      requiredQuestions: [{ question: 'Hotel name', hint: 'Needed for pickup' }],
      conditionalQuestions: [{ question: 'Child age', condition: 'when childCount > 0' }],
    });
    expect(resolved.guestExperience).not.toHaveProperty('ctaCopy');
    expect(resolved.release).toMatchObject({
      manualSoldOutOverride: true,
    });
    expect(resolved.policyMeta).toMatchObject({
      ageRestrictionOverride: '12+',
    });
  });
});
