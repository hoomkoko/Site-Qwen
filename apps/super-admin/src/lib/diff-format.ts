export type DiffRow = {
  path: string;
  before: unknown;
  after: unknown;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function compareValues(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function collectDiffRowsRecursive(
  before: unknown,
  after: unknown,
  path: string,
  depth: number,
  maxDepth: number
): DiffRow[] {
  if (compareValues(before, after)) {
    return [];
  }

  if (depth < maxDepth && isPlainObject(before) && isPlainObject(after)) {
    const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];

    return keys.flatMap((key) =>
      collectDiffRowsRecursive(
        before[key],
        after[key],
        path ? `${path}.${key}` : key,
        depth + 1,
        maxDepth
      )
    );
  }

  return [
    {
      path: path || 'value',
      before,
      after,
    },
  ];
}

export function collectDiffRows(before: unknown, after: unknown, maxDepth = 4): DiffRow[] {
  return collectDiffRowsRecursive(before, after, '', 0, maxDepth);
}

export function formatDiffValue(value: unknown) {
  if (value === null || value === undefined) {
    return '-';
  }

  if (typeof value === 'string') {
    return value.trim().length ? value : '-';
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  try {
    const serialized = JSON.stringify(value);
    return serialized.length > 180 ? `${serialized.slice(0, 177)}...` : serialized;
  } catch {
    return 'Unserializable';
  }
}
