'use client';

import { useState, useEffect, useCallback } from 'react';

export interface AnchorSection {
  id: string;
  label: string;
}

export interface UseTourAnchorsResult {
  /** Which anchor section is currently in view */
  activeId: string | null;
  /** Whether the user has scrolled past the gallery threshold */
  showNav: boolean;
  /** Smooth-scroll to a section by id */
  scrollTo: (id: string) => void;
}

/**
 * Tracks which PDP section is currently in the viewport and provides
 * a scrollTo helper. The anchor bar becomes visible once the user scrolls
 * past a configurable threshold (default: 320px).
 */
export function useTourAnchors(sectionIds: string[], threshold = 320): UseTourAnchorsResult {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showNav, setShowNav] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || sectionIds.length === 0) return;

    const handleScroll = () => {
      setShowNav(window.scrollY > threshold);

      const offset = 120; // account for sticky header + anchor bar
      let current: string | null = null;

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offset) current = id;
      }
      setActiveId(current);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [sectionIds, threshold]);

  const scrollTo = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const headerOffset = parseInt(
      getComputedStyle(document.documentElement).getPropertyValue('--header-offset') || '80',
      10
    );
    const top = el.getBoundingClientRect().top + window.scrollY - headerOffset - 48;
    window.scrollTo({ top, behavior: 'smooth' });
  }, []);

  return { activeId, showNav, scrollTo };
}
