'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState, useTransition } from 'react';

import type { DashboardDateRangeKey } from '@/lib/super-admin-dashboard-logic';

const PRESETS: { key: DashboardDateRangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: 'month', label: 'This month' },
  { key: 'custom', label: 'Custom' },
];

interface DashboardDateRangeProps {
  current: DashboardDateRangeKey;
  compareEnabled: boolean;
  customFrom: string;
  customTo: string;
}

export function DashboardDateRange({
  current,
  compareEnabled,
  customFrom,
  customTo,
}: DashboardDateRangeProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [draftFrom, setDraftFrom] = useState(customFrom);
  const [draftTo, setDraftTo] = useState(customTo);

  const paramSnapshot = useMemo(() => searchParams.toString(), [searchParams]);

  const applyParams = useCallback(
    (mutator: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(paramSnapshot);
      mutator(params);
      startTransition(() => {
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      });
    },
    [paramSnapshot, pathname, router]
  );

  const selectPreset = useCallback(
    (preset: DashboardDateRangeKey) => {
      applyParams((params) => {
        params.set('range', preset);
        if (preset !== 'custom') {
          params.delete('from');
          params.delete('to');
        } else {
          if (draftFrom) params.set('from', draftFrom);
          if (draftTo) params.set('to', draftTo);
        }
      });
    },
    [applyParams, draftFrom, draftTo]
  );

  const applyCustomRange = useCallback(() => {
    applyParams((params) => {
      params.set('range', 'custom');
      if (draftFrom) {
        params.set('from', draftFrom);
      } else {
        params.delete('from');
      }

      if (draftTo) {
        params.set('to', draftTo);
      } else {
        params.delete('to');
      }
    });
  }, [applyParams, draftFrom, draftTo]);

  return (
    <div className="ds-date-range-bar" data-pending={isPending ? 'true' : 'false'}>
      <div className="ds-date-presets" role="group" aria-label="Date range">
        {PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            className="ds-date-preset-btn"
            data-active={current === preset.key ? 'true' : 'false'}
            onClick={() => selectPreset(preset.key)}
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
          onChange={(event) =>
            applyParams((params) => {
              if (event.target.checked) {
                params.set('compare', 'prev');
              } else {
                params.delete('compare');
              }
            })
          }
          aria-label="Compare with previous equivalent period"
        />
        <span>Compare previous period</span>
      </label>

      {current === 'custom' ? (
        <div className="ds-custom-range-controls" role="group" aria-label="Custom date range">
          <label>
            <span className="sr-only">From date</span>
            <input
              type="date"
              value={draftFrom}
              onChange={(event) => setDraftFrom(event.target.value)}
            />
          </label>
          <label>
            <span className="sr-only">To date</span>
            <input
              type="date"
              value={draftTo}
              onChange={(event) => setDraftTo(event.target.value)}
            />
          </label>
          <button type="button" className="ds-custom-range-apply" onClick={applyCustomRange}>
            Apply
          </button>
        </div>
      ) : null}

      <button
        type="button"
        className="ds-refresh-btn"
        onClick={() => router.refresh()}
        aria-label="Refresh dashboard"
      >
        Refresh
      </button>
    </div>
  );
}
