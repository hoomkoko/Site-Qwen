import { describe, expect, it } from 'vitest';

import { summarizeCatalogChange } from '@/features/admin/catalog/lib/catalog-version-store';

describe('summarizeCatalogChange', () => {
  it('reports changed top-level fields', () => {
    const summary = summarizeCatalogChange(
      {
        title: 'Old title',
        status: 'draft',
        price: 120,
      },
      {
        title: 'New title',
        status: 'active',
        price: 120,
      }
    );

    expect(summary.changedFields).toEqual(['status', 'title']);
    expect(summary.totalChangedFields).toBe(2);
    expect(summary.beforeStatus).toBe('draft');
    expect(summary.afterStatus).toBe('active');
  });
});
