export interface MeetingAddressDraftRow {
  id: string;
  address: string;
  note: string | null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeMeetingAddressRows(rows: unknown): MeetingAddressDraftRow[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  return rows
    .map((row, index) => {
      const record = asRecord(row);
      if (!record) {
        return null;
      }

      const address = asString(record.address);
      if (!address) {
        return null;
      }

      return {
        id: asString(record.id) ?? `meeting-address-${index + 1}`,
        address,
        note: asString(record.note),
      };
    })
    .filter((row): row is MeetingAddressDraftRow => Boolean(row));
}

export function parseMeetingAddressRows(value: unknown): MeetingAddressDraftRow[] {
  if (typeof value === 'string') {
    const normalized = value.trim();

    if (normalized.startsWith('[')) {
      try {
        return normalizeMeetingAddressRows(JSON.parse(normalized));
      } catch {
        return [];
      }
    }

    return normalized
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((address, index) => ({
        id: `meeting-address-${index + 1}`,
        address,
        note: null,
      }));
  }

  return normalizeMeetingAddressRows(value);
}

export function serializeMeetingAddressRows(rows: unknown) {
  return JSON.stringify(normalizeMeetingAddressRows(rows));
}

export function buildMeetingAddressPayload(value: unknown) {
  return parseMeetingAddressRows(value).map((row, index) => ({
    id: row.id || `meeting-address-${index + 1}`,
    address: row.address,
    note: row.note,
  }));
}
