export interface FeatureFlagRecord {
  id: string;
  key: string;
  name: string;
  description?: string | null;
  variants: string[];
  allocation: Record<string, number>;
  isActive: boolean;
  startDate?: string | null;
  endDate?: string | null;
  updatedAtLabel: string;
  conversionRateLabel?: string;
  stats?: {
    totalVisitors?: number;
    totalConversions?: number;
  } | null;
}

export interface FeatureFlagsData {
  flags: FeatureFlagRecord[];
  counts: {
    total: number;
    active: number;
    scheduled: number;
    expired: number;
  };
}

export const NEW_FLAG_ID = '__new__';

export function normalizeAllocations(variants: string[], current: Record<string, number>) {
  if (variants.length === 0) {
    return {};
  }

  const next: Record<string, number> = {};
  let consumed = 0;

  variants.forEach((variant, index) => {
    const normalized = variant.trim();
    if (!normalized) {
      return;
    }

    if (index === variants.length - 1) {
      next[normalized] = Math.max(0, 100 - consumed);
      return;
    }

    const fallback = Math.floor(100 / variants.length);
    const value = Math.max(0, Math.min(100, Math.round(current[normalized] ?? fallback)));
    next[normalized] = value;
    consumed += value;
  });

  return next;
}

export function deriveLifecycle(flag: FeatureFlagRecord) {
  const now = Date.now();
  const start = flag.startDate ? new Date(flag.startDate).getTime() : null;
  const end = flag.endDate ? new Date(flag.endDate).getTime() : null;

  if (end && end < now) return { label: 'Expired', variant: 'danger' as const };
  if (start && start > now) return { label: 'Scheduled', variant: 'warning' as const };
  if (flag.isActive) return { label: 'Active', variant: 'success' as const };
  return { label: 'Inactive', variant: 'neutral' as const };
}
