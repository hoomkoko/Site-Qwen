/**
 * Shared runtime helpers used by Tour Studio, Option Studio,
 * and Homepage Control forms for safe data coercion.
 */

export function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function asString(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

export function asBoolean(value: unknown, fallback = false) {
  return typeof value === 'boolean' ? value : fallback;
}

export function asStringList(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean)
    : [];
}

export function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
    : [];
}

export function joinLines(values: string[] = []) {
  return values.join('\n');
}

export function createRowId(prefix: string, index: number) {
  if (typeof globalThis !== 'undefined' && typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `${prefix}-${index}`;
}

export function issues(messages: string[], severity: 'blocker' | 'warning') {
  return messages.map((message, index) => ({ id: `${severity}-${index}`, message, severity }));
}
