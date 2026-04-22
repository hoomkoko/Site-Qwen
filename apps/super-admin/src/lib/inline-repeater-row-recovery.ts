const MAX_NESTED_ROW_DEPTH = 4;

type RepeaterRow = Record<string, unknown>;

export const FAQ_ROW_KEYS = ['question', 'answer'] as const;
export const ITINERARY_ROW_KEYS = [
  'title',
  'description',
  'duration',
  'type',
  'lat',
  'lng',
] as const;

function isRepeaterRow(value: unknown): value is RepeaterRow {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parseSerializedRowCandidate(value: unknown, supportedKeys: readonly string[]) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  if (!normalized.startsWith('[') && !normalized.startsWith('{')) {
    return null;
  }

  try {
    const parsed = JSON.parse(normalized) as unknown;

    if (Array.isArray(parsed)) {
      const nested = parsed.find(
        (item) => isRepeaterRow(item) && supportedKeys.some((key) => key in item)
      );
      return isRepeaterRow(nested) ? nested : null;
    }

    return isRepeaterRow(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function recoverSerializedRepeaterRow(
  row: RepeaterRow,
  primaryKey: string,
  supportedKeys: readonly string[]
) {
  let current = row;

  for (let depth = 0; depth < MAX_NESTED_ROW_DEPTH; depth += 1) {
    const nested = parseSerializedRowCandidate(current[primaryKey], supportedKeys);

    if (!nested) {
      return current;
    }

    current = { ...current, ...nested };
  }

  return current;
}

export function recoverSerializedRepeaterRows(
  rows: unknown,
  primaryKey: string,
  supportedKeys: readonly string[]
) {
  if (!Array.isArray(rows)) {
    return [];
  }

  return rows
    .map((row) =>
      isRepeaterRow(row) ? recoverSerializedRepeaterRow(row, primaryKey, supportedKeys) : null
    )
    .filter((row): row is RepeaterRow => Boolean(row));
}
