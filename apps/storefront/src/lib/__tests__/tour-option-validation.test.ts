import { describe, expect, it } from 'vitest';

import {
  createTourOptionSchema,
  updateTourOptionSchema,
} from '@/features/admin/tour-options/lib/tour-option-schema';

describe('tour option validation', () => {
  it('accepts shell-style create payloads with nullable sort order and meeting override fields', () => {
    const parsed = createTourOptionSchema.safeParse({
      title: 'Morning Departure',
      price: 0,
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
    const parsed = updateTourOptionSchema.safeParse({
      sortOrder: null,
    });

    expect(parsed.success).toBe(true);
  });
});
