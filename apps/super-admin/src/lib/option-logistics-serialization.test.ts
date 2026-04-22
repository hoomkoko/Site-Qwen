import { describe, expect, it } from 'vitest';

import {
  buildMeetingAddressPayload,
  parseMeetingAddressRows,
  serializeMeetingAddressRows,
} from './option-logistics-serialization';

describe('option-logistics-serialization', () => {
  it('preserves meeting-address notes through serialize and payload building', () => {
    const serialized = serializeMeetingAddressRows([
      {
        id: 'meeting-address-1',
        address: 'Kabatas Square, Istanbul',
        note: 'Use the ferry-side entrance',
      },
    ]);

    expect(parseMeetingAddressRows(serialized)).toEqual([
      {
        id: 'meeting-address-1',
        address: 'Kabatas Square, Istanbul',
        note: 'Use the ferry-side entrance',
      },
    ]);

    expect(buildMeetingAddressPayload(serialized)).toEqual([
      {
        id: 'meeting-address-1',
        address: 'Kabatas Square, Istanbul',
        note: 'Use the ferry-side entrance',
      },
    ]);
  });

  it('supports legacy newline-formatted meeting addresses', () => {
    expect(parseMeetingAddressRows('Pier 1\nPier 2')).toEqual([
      {
        id: 'meeting-address-1',
        address: 'Pier 1',
        note: null,
      },
      {
        id: 'meeting-address-2',
        address: 'Pier 2',
        note: null,
      },
    ]);
  });
});
