import { describe, expect, it } from 'vitest';

import { resolveInitialOptionDrawerState } from './tour-studio-workspace-state';

describe('resolveInitialOptionDrawerState', () => {
  it('keeps the drawer closed for a new product with no options until the user opens it', () => {
    expect(
      resolveInitialOptionDrawerState({
        createOptionInDrawer: false,
        initialOptionId: null,
        onboarding: false,
        onboardingStep: 'option',
        openOptionsDrawer: false,
        optionsCount: 0,
      })
    ).toBe('closed');
  });

  it('opens the create drawer when the route explicitly requests option creation', () => {
    expect(
      resolveInitialOptionDrawerState({
        createOptionInDrawer: true,
        initialOptionId: null,
        onboarding: false,
        onboardingStep: 'option',
        openOptionsDrawer: false,
        optionsCount: 0,
      })
    ).toBe('create');
  });

  it('opens the drawer in list mode for onboarding when options already exist', () => {
    expect(
      resolveInitialOptionDrawerState({
        createOptionInDrawer: false,
        initialOptionId: null,
        onboarding: true,
        onboardingStep: 'option',
        openOptionsDrawer: false,
        optionsCount: 2,
      })
    ).toBe('list');
  });
});
