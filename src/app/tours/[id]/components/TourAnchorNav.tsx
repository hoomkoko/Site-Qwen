'use client';

import React, { useRef, useEffect, useMemo } from 'react';
import type { PdpSectionPresence } from '../lib/pdp-view-model';
import { useTourAnchors, type AnchorSection } from '../hooks/useTourAnchors';

interface TourAnchorNavProps {
  presence: PdpSectionPresence;
  uiText: (key: string, fallback: string) => string;
}

/**
 * Sticky anchor navigation bar that appears after the user scrolls past the
 * gallery. Each button scrolls smoothly to its section.
 */
export function TourAnchorNav({ presence, uiText }: TourAnchorNavProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const sections = useMemo<AnchorSection[]>(() => {
    const items: AnchorSection[] = [];
    if (presence.options) items.push({ id: 'options', label: uiText('options', 'Options') });
    if (presence.aboutActivity) items.push({ id: 'about', label: uiText('about', 'About') });
    if (presence.highlights)
      items.push({ id: 'highlights', label: uiText('highlights', 'Highlights') });
    if (presence.description)
      items.push({ id: 'description', label: uiText('description', 'Description') });
    if (presence.includesExcludes)
      items.push({ id: 'includes', label: uiText('includes_excludes', 'Includes') });
    if (presence.itinerary)
      items.push({ id: 'itinerary', label: uiText('itinerary', 'Itinerary') });
    if (presence.meeting) items.push({ id: 'meeting', label: uiText('meeting_point', 'Meeting') });
    if (presence.important)
      items.push({ id: 'important', label: uiText('important_info', 'Important') });
    if (presence.reviews) items.push({ id: 'reviews', label: uiText('reviews', 'Reviews') });
    return items;
  }, [presence, uiText]);

  const sectionIds = useMemo(() => sections.map((s) => s.id), [sections]);
  const { activeId, showNav, scrollTo } = useTourAnchors(sectionIds);

  // Auto-scroll the active tab into view in the horizontal bar
  // Uses container.scrollBy instead of scrollIntoView to avoid hijacking page scroll
  useEffect(() => {
    if (!activeId || !scrollRef.current) return;
    const container = scrollRef.current;
    const active = container.querySelector(`[data-anchor="${activeId}"]`) as HTMLElement;
    if (!active) return;
    const containerRect = container.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    const offset =
      activeRect.left - containerRect.left - container.clientWidth / 2 + active.offsetWidth / 2;
    container.scrollBy({ left: offset, behavior: 'smooth' });
  }, [activeId]);

  if (sections.length < 2 || !showNav) return null;

  return (
    <nav
      className="bg-background/95 border-border sticky top-[var(--header-offset,72px)] z-30 border-b backdrop-blur-sm"
      aria-label="Page sections"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div ref={scrollRef} className="scrollbar-hide flex gap-1 overflow-x-auto py-1">
          {sections.map((s) => (
            <button
              key={s.id}
              data-anchor={s.id}
              onClick={() => scrollTo(s.id)}
              className={[
                'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
                activeId === s.id
                  ? 'bg-marine text-white'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              ].join(' ')}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
