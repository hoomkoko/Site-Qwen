import { describe, expect, it } from 'vitest';

import {
  superAdminOptionStudioCreateSchema,
  superAdminOptionStudioPatchSchema,
} from '@sealand/validation';

describe('tour option validation', () => {
  it('accepts shell-style create payloads with nullable sort order and meeting override fields', () => {
    const parsed = superAdminOptionStudioCreateSchema.safeParse({
      tourId: 'tour-1',
      title: 'Morning Departure',
      status: 'active',
      price: 0,
      pricingType: 'PER_PERSON',
      sortOrder: null,
      meetingOverride: {
        label: null,
        address: null,
        instructions: null,
      },
    });

    expect(parsed.success).toBe(true);
  });

  it('accepts update payloads with null sort order', () => {
    const parsed = superAdminOptionStudioPatchSchema.safeParse({
      tourId: 'tour-1',
      optionId: 'option-1',
      sortOrder: null,
    });

    expect(parsed.success).toBe(true);
  });
});
