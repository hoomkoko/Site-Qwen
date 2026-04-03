'use client';

import { create } from 'zustand';

const RECENTLY_VIEWED_KEY = 'sealand_recently_viewed';
const MAX_RECENTLY_VIEWED = 8;

export interface RecentlyViewedItem {
  id: string;
  title: string;
  href: string;
  image?: string | null;
  price?: number | null;
  categoryName?: string | null;
  locationName?: string | null;
  viewedAt: string;
}

interface RecentlyViewedStore {
  items: RecentlyViewedItem[];
  _hydrated: boolean;
  _hydrate: () => void;
  trackViewed: (item: Omit<RecentlyViewedItem, 'viewedAt'>) => void;
  clearRecentlyViewed: () => void;
}

function readStoredItems(): RecentlyViewedItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(
      localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]'
    ) as RecentlyViewedItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const useRecentlyViewedStore = create<RecentlyViewedStore>((set) => ({
  items: [],
  _hydrated: false,
  _hydrate: () => set({ items: readStoredItems(), _hydrated: true }),
  trackViewed: (item) =>
    set((state) => {
      const nextItem: RecentlyViewedItem = { ...item, viewedAt: new Date().toISOString() };
      const deduped = state.items.filter((entry) => entry.id !== item.id);
      const next = [nextItem, ...deduped].slice(0, MAX_RECENTLY_VIEWED);
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      return { items: next };
    }),
  clearRecentlyViewed: () => {
    localStorage.removeItem(RECENTLY_VIEWED_KEY);
    set({ items: [] });
  },
}));

/** Drop-in replacement for the old useRecentlyViewed context hook */
export function useRecentlyViewed() {
  const store = useRecentlyViewedStore();
  // Hydrate once from localStorage on first client render
  if (!store._hydrated && typeof window !== 'undefined') {
    store._hydrate();
  }
  return {
    items: store.items,
    trackViewed: store.trackViewed,
    clearRecentlyViewed: store.clearRecentlyViewed,
  };
}
