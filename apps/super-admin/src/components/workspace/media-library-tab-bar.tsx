'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export type MediaLibraryTab = 'browse' | 'upload' | 'review' | 'duplicates' | 'reorder';

const TABS: { id: MediaLibraryTab; label: string }[] = [
  { id: 'browse', label: 'Browse & Inspect' },
  { id: 'upload', label: 'Upload' },
  { id: 'review', label: 'Review Queue' },
  { id: 'duplicates', label: 'Duplicates' },
  { id: 'reorder', label: 'Reorder' },
];

function buildTabHref(tab: MediaLibraryTab, params: URLSearchParams) {
  const next = new URLSearchParams(params);
  if (tab === 'browse') {
    next.delete('tab');
  } else {
    next.set('tab', tab);
  }
  next.delete('page');
  const qs = next.toString();
  return qs ? `/content-media/library?${qs}` : '/content-media/library';
}

interface MediaLibraryTabBarProps {
  activeTab: MediaLibraryTab;
  reviewCount: number;
  duplicateCount: number;
}

export function MediaLibraryTabBar({
  activeTab,
  reviewCount,
  duplicateCount,
}: MediaLibraryTabBarProps) {
  const searchParams = useSearchParams();

  const badges: Partial<Record<MediaLibraryTab, number>> = {
    review: reviewCount,
    duplicates: duplicateCount,
  };

  return (
    <nav className="ml-tab-bar" aria-label="Media library tabs">
      {TABS.map((tab) => {
        const badge = badges[tab.id] ?? 0;
        return (
          <Link
            key={tab.id}
            href={buildTabHref(tab.id, searchParams)}
            className="ml-tab"
            data-active={activeTab === tab.id ? 'true' : 'false'}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            {tab.label}
            {badge > 0 && <span className="ml-tab-badge">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
