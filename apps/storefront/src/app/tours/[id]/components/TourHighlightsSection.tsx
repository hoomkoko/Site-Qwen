'use client';

import React from 'react';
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
      <ul className="text-foreground m-0 max-w-[760px] list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
        {highlights.map((h, i) => (
          <li key={i}>{humanizeLabel(h)}</li>
        ))}
      </ul>
    </TourSectionShell>
  );
}
