'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
import { TourSectionShell } from './TourSectionShell';

interface TourHighlightsSectionProps {
  highlights: string[];
  uiText: (key: string, fallback: string) => string;
}

export function TourHighlightsSection({ highlights, uiText }: TourHighlightsSectionProps) {
  if (!highlights.length) return null;

  return (
    <TourSectionShell id="highlights" title={uiText('highlights', 'Highlights')}>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        {highlights.map((h, i) => (
          <li
            key={i}
            className="border-border flex items-start gap-3 border-t pt-3 text-base leading-relaxed first:border-t-0 first:pt-0 sm:first:border-t sm:first:pt-3"
          >
            <Check size={17} className="text-marine mt-1 shrink-0" />
            <span className="text-foreground">{humanizeLabel(h)}</span>
          </li>
        ))}
      </ul>
    </TourSectionShell>
  );
}
