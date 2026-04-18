'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

// ─── Saved Views ──────────────────────────────────────────────────────────────
// Predefined filter combinations stored as URL query strings (ADR-03).

export interface SavedView {
  key: string;
  label: string;
  description: string;
  params: Record<string, string>;
}

export const SAVED_VIEWS: SavedView[] = [
  {
    key: 'all',
    label: 'All bookings',
    description: 'No filters applied',
    params: {},
  },
  {
    key: 'action-queue',
    label: 'Action queue',
    description: 'Bookings needing operator triage',
    params: { issueState: 'actionable' },
  },
  {
    key: 'pending',
    label: 'Pending confirmation',
    description: 'Awaiting status change',
    params: { status: 'pending' },
  },
  {
    key: 'issues',
    label: 'Issues only',
    description: 'Payment or fulfillment issues',
    params: { issueState: 'issue' },
  },
  {
    key: 'cancelled',
    label: 'Cancelled / refunds',
    description: 'Cancelled and refunded bookings',
    params: { status: 'cancelled' },
  },
  {
    key: 'flagged',
    label: 'Flagged for review',
    description: 'Manually flagged bookings',
    params: { flagged: 'true' },
  },
];

function viewMatchesCurrent(view: SavedView, currentParams: URLSearchParams): boolean {
  const keys = Object.keys(view.params);
  if (keys.length === 0) {
    // "All bookings" matches when no filter params are set
    return (
      !currentParams.get('status') &&
      !currentParams.get('issueState') &&
      !currentParams.get('flagged') &&
      !currentParams.get('query')
    );
  }
  return keys.every((key) => currentParams.get(key) === view.params[key]);
}

function buildViewUrl(view: SavedView): string {
  const qs = new URLSearchParams(view.params).toString();
  return `/bookings${qs ? `?${qs}` : ''}`;
}

export function SavedViewSelector() {
  const searchParams = useSearchParams();

  return (
    <div className="saved-view-selector" role="tablist" aria-label="Saved views">
      {SAVED_VIEWS.map((view) => {
        const active = viewMatchesCurrent(view, searchParams);
        return (
          <Link
            key={view.key}
            href={buildViewUrl(view)}
            role="tab"
            className="saved-view-tab"
            data-active={active ? 'true' : 'false'}
            aria-selected={active}
            title={view.description}
          >
            {view.label}
          </Link>
        );
      })}
    </div>
  );
}
