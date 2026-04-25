'use client';

import React from 'react';
import { humanizeLabel } from './pdpUtils';
import { PDP_CONTENT_LIST } from './pdpTypography';
import { TourSectionShell } from './TourSectionShell';

interface TourHighlightsSectionProps {
  highlights: string[];
  uiText: (key: string, fallback: string) => string;
}

export function TourHighlightsSection({ highlights, uiText }: TourHighlightsSectionProps) {
  if (!highlights.length) return null;

  return (
    <TourSectionShell id="highlights" title={uiText('highlights', 'Highlights')}>
      <ul className={PDP_CONTENT_LIST}>
        {highlights.map((h, i) => (
          <li key={i}>{humanizeLabel(h)}</li>
        ))}
      </ul>
    </TourSectionShell>
  );
}
