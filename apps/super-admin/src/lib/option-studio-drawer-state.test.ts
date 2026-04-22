import { describe, expect, it } from 'vitest';

import { NEW_OPTION_DRAFT_ID, resolveOptionStudioDrawerState } from './option-studio-drawer-state';

describe('resolveOptionStudioDrawerState', () => {
  it('opens the first existing option when no explicit option id is provided', () => {
    expect(
      resolveOptionStudioDrawerState({
        optionIds: ['option-1', 'option-2'],
      })
    ).toEqual({ view: 'edit', selectedId: 'option-1' });
  });

  it('keeps the requested option selected when it exists', () => {
    expect(
      resolveOptionStudioDrawerState({
        optionIds: ['option-1', 'option-2'],
        preferredOptionId: 'option-2',
      })
    ).toEqual({ view: 'edit', selectedId: 'option-2' });
  });

  it('falls back to create mode when the tour has no options yet', () => {
    expect(
      resolveOptionStudioDrawerState({
        optionIds: [],
        allowCreateDraft: true,
      })
    ).toEqual({ view: 'create', selectedId: NEW_OPTION_DRAFT_ID });
  });

  it('returns idle when there is no option to restore and drafts are not allowed', () => {
    expect(
      resolveOptionStudioDrawerState({
        optionIds: [],
      })
    ).toEqual({ view: 'idle', selectedId: null });
  });
});
