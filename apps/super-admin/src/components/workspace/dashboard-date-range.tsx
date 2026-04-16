'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useTransition } from 'react';

export type DateRangeKey = 'today' | '7d' | '30d' | 'month';

const PRESETS: { key: DateRangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: 'month', label: 'This month' },
];

interface DashboardDateRangeProps {
  current: DateRangeKey;
  compareEnabled: boolean;
}

export function DashboardDateRange({ current, compareEnabled }: DashboardDateRangeProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === null) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      startTransition(() => {
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      });
    },
    [router, pathname, searchParams]
  );

  return (
    <div className="ds-date-range-bar" data-pending={isPending ? 'true' : 'false'}>
      <div className="ds-date-presets" role="group" aria-label="Date range">
        {PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            className="ds-date-preset-btn"
            data-active={current === preset.key ? 'true' : 'false'}
            onClick={() => updateParam('range', preset.key)}
            aria-pressed={current === preset.key}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <label className="ds-compare-toggle">
        <input
          type="checkbox"
          checked={compareEnabled}
          onChange={(e) => updateParam('compare', e.target.checked ? 'prev' : null)}
          aria-label="Compare to previous period"
        />
        <span>Compare</span>
      </label>

      <button
        type="button"
        className="ds-refresh-btn"
        onClick={() => router.refresh()}
        aria-label="Refresh dashboard"
        title="Refresh"
      >
        ↻
      </button>
    </div>
  );
}
