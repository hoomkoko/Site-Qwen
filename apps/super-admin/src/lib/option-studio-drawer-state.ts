export const NEW_OPTION_DRAFT_ID = '__new_option__';

export type OptionStudioDrawerView = 'idle' | 'edit' | 'create';

export function resolveOptionStudioDrawerState({
  optionIds,
  preferredOptionId = null,
  allowCreateDraft = false,
}: {
  optionIds: readonly string[];
  preferredOptionId?: string | null;
  allowCreateDraft?: boolean;
}): { view: OptionStudioDrawerView; selectedId: string | null } {
  if (preferredOptionId && optionIds.includes(preferredOptionId)) {
    return { view: 'edit', selectedId: preferredOptionId };
  }

  const fallbackOptionId = optionIds[0] ?? null;
  if (fallbackOptionId) {
    return { view: 'edit', selectedId: fallbackOptionId };
  }

  if (allowCreateDraft) {
    return { view: 'create', selectedId: NEW_OPTION_DRAFT_ID };
  }

  return { view: 'idle', selectedId: null };
}
