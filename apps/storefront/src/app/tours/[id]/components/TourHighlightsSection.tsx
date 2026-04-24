'use client';

import React from 'react';
import { Star } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
import { TourSectionShell } from './TourSectionShell';

interface TourHighlightsSectionProps {
  highlights: string[];
  uiText: (key: string, fallback: string) => string;
}

export function TourHighlightsSection({ highlights, uiText }: TourHighlightsSectionProps) {
  if (!highlights.length) return null;

  return (
    <TourSectionShell
      id="highlights"
      title={uiText('highlights', 'Highlights')}
      icon={<Star size={22} />}
    >
      <div className="flex flex-col gap-3">
        {highlights.map((h, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="bg-marine/10 text-marine inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold">
              {i + 1}
            </div>
            <span className="text-foreground line-clamp-3">{humanizeLabel(h)}</span>
          </div>
        ))}
      </div>
    </TourSectionShell>
  );
}
