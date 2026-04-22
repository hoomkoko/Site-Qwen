export type TourStudioDrawerState = 'closed' | 'list' | 'create' | string;

interface ResolveInitialOptionDrawerStateArgs {
  createOptionInDrawer: boolean;
  initialOptionId: string | null;
  openOptionsDrawer: boolean;
  optionsCount: number;
}

export function resolveInitialOptionDrawerState({
  createOptionInDrawer,
  initialOptionId,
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

  if (openOptionsDrawer) {
    return requiresFirstOption ? 'create' : 'list';
  }

  return 'closed';
}
