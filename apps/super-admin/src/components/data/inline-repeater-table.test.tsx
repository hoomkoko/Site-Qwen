// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { InlineRepeaterTable, type ColumnDef } from './inline-repeater-table';

describe('InlineRepeaterTable', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }

    container?.remove();
    root = null;
    container = null;
  });

  it('renders per-field labels for stacked narrow-screen rows', async () => {
    const onChange = vi.fn();
    const columns: ColumnDef[] = [
      { key: 'title', label: 'Stop title', type: 'text' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'duration', label: 'Duration', type: 'text' },
      {
        key: 'type',
        label: 'Type',
        type: 'select',
        options: [{ value: 'visit', label: 'Visit' }],
      },
    ];

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <InlineRepeaterTable
          name="itineraryEntries"
          label="Itinerary"
          columns={columns}
          value={[
            {
              title: 'Rustem Pasa Mosque',
              description: 'Guided stop',
              duration: '45 min',
              type: 'visit',
            },
          ]}
          onChange={onChange}
        />
      );
    });

    const rowLabel = container.querySelector('.irt-row-label');
    const cellLabels = [...container.querySelectorAll('.irt-cell-label')].map((node) =>
      node.textContent?.trim()
    );

    expect(rowLabel?.textContent).toBe('Row 1');
    expect(cellLabels).toEqual(
      expect.arrayContaining(['Stop title', 'Description', 'Duration', 'Type', 'Actions'])
    );
  });
});
