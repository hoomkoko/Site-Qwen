'use client';

import React from 'react';
import { Check, X } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
import { TourSectionShell } from './TourSectionShell';

interface TourIncludesExcludesSectionProps {
  inclusions: string[];
  exclusions: string[];
  uiText: (key: string, fallback: string) => string;
}

export function TourIncludesExcludesSection({
  inclusions,
  exclusions,
  uiText,
}: TourIncludesExcludesSectionProps) {
  if (!inclusions.length && !exclusions.length) return null;

  return (
    <TourSectionShell id="includes" title={uiText('includes', 'Includes')}>
      <div className="grid max-w-[900px] gap-1.5">
        {inclusions.map((item, i) => (
          <div
            key={`included-${i}`}
            className="text-foreground flex items-start gap-3 text-lg leading-snug font-semibold"
          >
            <Check size={18} className="mt-1 shrink-0 text-[var(--color-success)]" />
            <span>{humanizeLabel(item)}</span>
          </div>
        ))}
        {exclusions.map((item, i) => (
          <div
            key={`excluded-${i}`}
            className="text-foreground flex items-start gap-3 text-lg leading-snug font-semibold"
          >
            <X size={18} className="mt-1 shrink-0 text-[var(--color-error)]" />
            <span>{humanizeLabel(item)}</span>
          </div>
        ))}
      </div>
    </TourSectionShell>
  );
}
