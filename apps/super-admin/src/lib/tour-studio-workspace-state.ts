export type TourStudioOnboardingStep = 'option' | 'media' | 'pricing' | 'studio';

export type TourStudioDrawerState = 'closed' | 'list' | 'create' | string;

interface ResolveInitialOptionDrawerStateArgs {
  createOptionInDrawer: boolean;
  initialOptionId: string | null;
  onboarding: boolean;
  onboardingStep: TourStudioOnboardingStep;
  openOptionsDrawer: boolean;
  optionsCount: number;
}

export function resolveInitialOptionDrawerState({
  createOptionInDrawer,
  initialOptionId,
  onboarding,
  onboardingStep,
  openOptionsDrawer,
  optionsCount,
}: ResolveInitialOptionDrawerStateArgs): TourStudioDrawerState {
  const requiresFirstOption = optionsCount === 0;

  if (initialOptionId) {
    return initialOptionId;
  }

  if (createOptionInDrawer) {
    return 'create';
  }

  if (openOptionsDrawer || (onboarding && onboardingStep === 'option')) {
    return requiresFirstOption ? 'create' : 'list';
  }

  return 'closed';
}
