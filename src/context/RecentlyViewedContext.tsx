'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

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

interface RecentlyViewedContextType {
  items: RecentlyViewedItem[];
  trackViewed: (item: Omit<RecentlyViewedItem, 'viewedAt'>) => void;
  clearRecentlyViewed: () => void;
}

const RecentlyViewedContext = createContext<RecentlyViewedContextType | null>(null);

function readStoredItems(): RecentlyViewedItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]') as RecentlyViewedItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function RecentlyViewedProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<RecentlyViewedItem[]>([]);

  useEffect(() => {
    setItems(readStoredItems());
  }, []);

  const trackViewed = useCallback((item: Omit<RecentlyViewedItem, 'viewedAt'>) => {
    setItems((current) => {
      const nextItem: RecentlyViewedItem = { ...item, viewedAt: new Date().toISOString() };
      const deduped = current.filter((entry) => entry.id !== item.id);
      const next = [nextItem, ...deduped].slice(0, MAX_RECENTLY_VIEWED);
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearRecentlyViewed = useCallback(() => {
    localStorage.removeItem(RECENTLY_VIEWED_KEY);
    setItems([]);
  }, []);

  const value = useMemo(
    () => ({ items, trackViewed, clearRecentlyViewed }),
    [items, trackViewed, clearRecentlyViewed]
  );

  return (
    <RecentlyViewedContext.Provider value={value}>
      {children}
    </RecentlyViewedContext.Provider>
  );
}

export function useRecentlyViewed() {
  const context = useContext(RecentlyViewedContext);
  if (!context) throw new Error('useRecentlyViewed must be used within RecentlyViewedProvider');
  return context;
}
