'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

import { TOUR_STUDIO_TABS, type TourStudioTabId } from './tour-studio-tab-defs';

interface TourStudioTabNavProps {
  activeTab: TourStudioTabId;
  /** Per-tab blocker/warning counts to show a dot indicator */
  tabAlerts?: Partial<Record<TourStudioTabId, { blockers: number; warnings: number }>>;
}

export function TourStudioTabNav({ activeTab, tabAlerts = {} }: TourStudioTabNavProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function hrefForTab(tabId: TourStudioTabId) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', tabId);
    // Clear section when switching tabs so we don't jump to a stale section
    params.delete('section');
    return `${pathname}?${params.toString()}`;
  }

  return (
    <nav className="ts-tab-nav" aria-label="Tour studio sections">
      <div className="ts-tab-nav-list" role="tablist">
        {TOUR_STUDIO_TABS.map((tab) => {
          const alerts = tabAlerts[tab.id];
          const hasBlocker = (alerts?.blockers ?? 0) > 0;
          const hasWarning = (alerts?.warnings ?? 0) > 0;
          const isActive = activeTab === tab.id;

          return (
            <Link
              key={tab.id}
              href={hrefForTab(tab.id)}
              role="tab"
              aria-selected={isActive}
              aria-label={
                hasBlocker
                  ? `${tab.label} — has blockers`
                  : hasWarning
                    ? `${tab.label} — has warnings`
                    : tab.label
              }
              className="ts-tab-nav-item"
              data-active={isActive ? 'true' : undefined}
              data-alert={hasBlocker ? 'blocker' : hasWarning ? 'warning' : undefined}
            >
              {tab.label}
              {(hasBlocker || hasWarning) && (
                <span className="ts-tab-alert-dot" aria-hidden="true" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
