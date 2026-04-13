export interface DiffRow {
  field: string;
  before: unknown;
  after: unknown;
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function buildDiffRows(before: unknown, after: unknown, maxRows = 24): DiffRow[] {
  const beforeRecord = asRecord(before);
  const afterRecord = asRecord(after);

  if (!beforeRecord && !afterRecord) {
    if (JSON.stringify(before) === JSON.stringify(after)) {
      return [];
    }

    return [
      {
        field: 'value',
        before,
        after,
      },
    ];
  }

  const keys = new Set<string>([
    ...Object.keys(beforeRecord ?? {}),
    ...Object.keys(afterRecord ?? {}),
  ]);

  return [...keys]
    .sort()
    .filter((key) => JSON.stringify(beforeRecord?.[key]) !== JSON.stringify(afterRecord?.[key]))
    .slice(0, maxRows)
    .map((key) => ({
      field: key,
      before: beforeRecord?.[key],
      after: afterRecord?.[key],
    }));
}

export function formatDiffValue(value: unknown, maxLength = 120) {
  if (value === null || value === undefined) {
    return '—';
  }

  if (typeof value === 'string') {
    const normalized = value.trim();
    return normalized.length > maxLength ? `${normalized.slice(0, maxLength)}…` : normalized;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  const serialized = JSON.stringify(value);
  if (!serialized) {
    return '—';
  }

  return serialized.length > maxLength ? `${serialized.slice(0, maxLength)}…` : serialized;
}
